import { useKV } from 'nitro/kv'
import type { Wall } from '~/lib/cell-style'
import type { Work, WorkDetails, WorkImage } from '~/lib/work'
import { jpegSize } from './jpeg.server'
import { sampleWorks } from './sample-works.server'

/** The whole catalogue is one ordered list: its order is the order on the wall. */
const CATALOGUE = 'catalogue.json'
const WALL = 'wall.json'
const MEDIA_PREFIX = '/media/'

const store = () => useKV('saniart')

export async function readWorks(): Promise<Work[]> {
  return (await store().getItem<Work[]>(CATALOGUE)) ?? sampleWorks
}

export async function readWall(): Promise<Wall> {
  return (await store().getItem<Wall>(WALL)) ?? {}
}

export async function writeWall(wall: Wall) {
  await store().setItem(WALL, wall)
}

// Changes run one after another so that two quick edits cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve()

function changeWorks<T>(change: (works: Work[]) => Promise<T> | T): Promise<T> {
  const run = queue.then(async () => {
    const works = structuredClone(await readWorks())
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

function uniqueSlug(title: string, works: Work[]) {
  const base = slugify(title)
  let slug = base
  for (let n = 2; works.some((work) => work.slug === slug); n++) slug = `${base}-${n}`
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
    if (!current) return null
    if (newImage) replaced = current.image
    const work: Work = { ...details, slug, image: newImage ?? current.image }
    works[index] = work
    return work
  })
  // Only drop the old file once the catalogue no longer points at it.
  if (!updated && newImage) await deleteImage(newImage)
  if (replaced) await deleteImage(replaced)
  return updated
}

export async function deleteWork(slug: string) {
  const removed = await changeWorks((works) => {
    const index = works.findIndex((work) => work.slug === slug)
    return index === -1 ? null : (works.splice(index, 1)[0] ?? null)
  })
  if (removed) await deleteImage(removed.image)
}

export function moveWork(slug: string, by: -1 | 1) {
  return changeWorks((works) => {
    const from = works.findIndex((work) => work.slug === slug)
    const to = from + by
    if (from === -1 || to < 0 || to >= works.length) return
    const [work] = works.splice(from, 1)
    if (work) works.splice(to, 0, work)
  })
}
