import { useKV } from 'nitro/kv'
import type { Wall } from '~/lib/cell-style'
import { trashDaysLeft, type TrashedWork, type Work, type WorkDetails, type WorkImage } from '~/lib/work'
import { jpegSize } from './jpeg.server'
import { sampleWorks } from './sample-works.server'

/**
 * The whole catalogue is one ordered list: its order is the order on the wall.
 * Trashed pictures keep their place in it, so restoring one puts it back where it was.
 */
const CATALOGUE = 'catalogue.json'
const WALL = 'wall.json'
const MEDIA_PREFIX = '/media/'

/** These would collide with the pages /admin/new and /admin/trash. */
const RESERVED_SLUGS = ['new', 'trash']

type StoredWork = Work | TrashedWork

const store = () => useKV('saniart')

const isTrashed = (work: StoredWork): work is TrashedWork => 'deletedAt' in work
const isExpired = (work: StoredWork) => isTrashed(work) && trashDaysLeft(work.deletedAt) <= 0

async function readCatalogue(): Promise<StoredWork[]> {
  return (await store().getItem<StoredWork[]>(CATALOGUE)) ?? sampleWorks
}

/** Everything but the trash, hidden pictures included. Only for the artist. */
export async function readAllWorks(): Promise<Work[]> {
  return (await readCatalogue()).filter((work) => !isTrashed(work))
}

/** The pictures on the wall, as visitors see them. */
export async function readWorks(): Promise<Work[]> {
  return (await readAllWorks()).filter((work) => !work.hidden)
}

/** Pictures that can still be restored, last deleted first. */
export async function readTrash(): Promise<TrashedWork[]> {
  return (await readCatalogue())
    .filter(isTrashed)
    .filter((work) => !isExpired(work))
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
}

export async function readWall(): Promise<Wall> {
  return (await store().getItem<Wall>(WALL)) ?? {}
}

export async function writeWall(wall: Wall) {
  await store().setItem(WALL, wall)
}

// Changes run one after another so that two quick edits cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve()

function changeWorks<T>(change: (works: StoredWork[]) => Promise<T> | T): Promise<T> {
  const run = queue.then(async () => {
    const works = structuredClone(await readCatalogue())
    const result = await change(works)
    await store().setItem(CATALOGUE, works)
    return result
  })
  queue = run.catch(() => undefined)
  return run
}

export function slugify(title: string) {
  const slug = title
    .replace(/[əƏ]/g, 'e')
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-|-$/g, '')
  return slug || 'picture'
}

function uniqueSlug(title: string, works: StoredWork[]) {
  const base = slugify(title)
  const taken = new Set([...RESERVED_SLUGS, ...works.map((work) => work.slug)])
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  return slug
}

async function saveImage(bytes: Uint8Array): Promise<WorkImage> {
  const size = jpegSize(bytes)
  if (!size) throw new Error('That file is not a readable JPEG image.')
  const id = `${crypto.randomUUID()}.jpg`
  await store().setItemRaw(`media:${id}`, bytes)
  return { src: MEDIA_PREFIX + id, ...size }
}

async function deleteImage(image: WorkImage) {
  // Sample pictures are static files and stay where they are.
  if (image.src.startsWith(MEDIA_PREFIX)) {
    await store().removeItem(`media:${image.src.slice(MEDIA_PREFIX.length)}`)
  }
}

export async function readImage(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!/^[0-9a-f-]{36}\.jpg$/.test(id)) return null
  const raw = await store().getItemRaw<Uint8Array>(`media:${id}`)
  return raw ? new Uint8Array(raw) : null
}

/** The image file of a hidden or trashed picture must not be public either. */
export async function isImagePrivate(id: string) {
  const work = (await readCatalogue()).find(({ image }) => image.src === MEDIA_PREFIX + id)
  return !!work && (isTrashed(work) || !!work.hidden)
}

export async function createWork(details: WorkDetails, bytes: Uint8Array) {
  const image = await saveImage(bytes)
  return changeWorks((works) => {
    const work: Work = { ...details, slug: uniqueSlug(details.title, works), image }
    works.unshift(work)
    return work
  })
}

/** The slug never changes after creation, so shared links keep working. */
export async function updateWork(slug: string, details: WorkDetails, bytes: Uint8Array | null) {
  const newImage = bytes && (await saveImage(bytes))
  let replaced: WorkImage | null = null
  const updated = await changeWorks((works) => {
    const index = works.findIndex((work) => work.slug === slug)
    const current = works[index]
    if (!current || isTrashed(current)) return null
    if (newImage) replaced = current.image
    const work: Work = { ...current, ...details, image: newImage ?? current.image }
    works[index] = work
    return work
  })
  // Only drop the old file once the catalogue no longer points at it.
  if (!updated && newImage) await deleteImage(newImage)
  if (replaced) await deleteImage(replaced)
  return updated
}

export function setWorkHidden(slug: string, hidden: boolean) {
  return changeWorks((works) => {
    const work = works.find((work) => work.slug === slug)
    if (work && !isTrashed(work)) work.hidden = hidden
  })
}

export function trashWork(slug: string) {
  return changeWorks((works) => {
    const index = works.findIndex((work) => work.slug === slug)
    const work = works[index]
    if (work && !isTrashed(work)) works[index] = { ...work, deletedAt: new Date().toISOString() }
  })
}

export function restoreWork(slug: string): Promise<Work | null> {
  return changeWorks((works) => {
    const index = works.findIndex((work) => work.slug === slug)
    const work = works[index]
    if (!work || !isTrashed(work) || isExpired(work)) return null
    const { deletedAt: _deletedAt, ...restored } = work
    works[index] = restored
    return restored
  })
}

/** Deletes pictures whose time in the trash is up. Runs daily, see `purge-trash.task.ts`. */
export async function purgeTrash(): Promise<number> {
  if (!(await readCatalogue()).some(isExpired)) return 0
  return changeWorks(async (works) => {
    const expired = works.filter(isExpired)
    // Files first: if one fails, the picture stays listed and the next run tries again.
    for (const work of expired) await deleteImage(work.image)
    for (const work of expired) works.splice(works.indexOf(work), 1)
    return expired.length
  })
}

export function moveWork(slug: string, by: -1 | 1) {
  return changeWorks((works) => {
    const from = works.findIndex((work) => work.slug === slug)
    const work = works[from]
    if (!work || isTrashed(work)) return
    // Step over trashed pictures, which the artist does not see in the list.
    let to = from + by
    for (let next = works[to]; next && isTrashed(next); next = works[to]) to += by
    if (!works[to]) return
    works.splice(from, 1)
    works.splice(to, 0, work)
  })
}
