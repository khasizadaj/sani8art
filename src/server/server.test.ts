import { afterEach, describe, expect, it, vi } from 'vitest'
import { jpegSize } from './jpeg.server'

const items = new Map<string, unknown>()
vi.mock('nitro/kv', () => ({
  useKV: () => ({
    getItem: async (key: string) => structuredClone(items.get(key)) ?? null,
    setItem: async (key: string, value: unknown) => void items.set(key, structuredClone(value)),
    getItemRaw: async (key: string) => items.get(key) ?? null,
    setItemRaw: async (key: string, value: unknown) => void items.set(key, value),
    removeItem: async (key: string) => void items.delete(key),
  }),
}))

const {
  createWork,
  isImagePrivate,
  moveWork,
  purgeTrash,
  readAllWorks,
  readImage,
  readTrash,
  readWall,
  readWorks,
  restoreWork,
  setWorkHidden,
  slugify,
  trashWork,
  updateWork,
  writeWall,
} = await import('./works.server')

// SOI, then a baseline frame header for 300 × 200.
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 200, 1, 44, 1, 0, 0, 0])
const imageId = (src: string) => src.replace('/media/', '')

describe('jpegSize', () => {
  it('reads the size', () => expect(jpegSize(jpeg)).toEqual({ width: 300, height: 200 }))
  it('rejects other files', () => {
    expect(jpegSize(new TextEncoder().encode('<svg onload="alert(1)"/>'))).toBeNull()
    expect(jpegSize(new Uint8Array())).toBeNull()
  })
})

describe('colours', () => {
  it('saves the override and can turn it off again', async () => {
    expect(await readWall()).toEqual({})
    await writeWall({ background: 'ash' })
    expect(await readWall()).toEqual({ background: 'ash' })
    await writeWall({})
    expect(await readWall()).toEqual({})
  })

  it("saves a picture's own background", async () => {
    const { slug, image: _i, ...details } = (await readWorks())[0]!
    await updateWork(slug, { ...details, cell: { background: '#123456' } }, null)
    expect((await readWorks())[0]!.cell).toEqual({ background: '#123456' })
  })
})

describe('works', () => {
  it('makes slugs from any title', () => {
    expect(slugify('Gecə Pəncərəsi')).toBe('gece-penceresi')
    expect(slugify('Çiçək & Işıq!')).toBe('cicek-isiq')
    expect(slugify('夜')).toBe('picture')
  })

  it('creates, replaces the image and reorders', async () => {
    const [sample] = await readWorks()
    const { slug: _s, image: _i, ...details } = sample!
    const created = await createWork(details, jpeg)
    expect(created.slug).toBe('two-pomegranates')
    expect(created.image).toMatchObject({ width: 300, height: 200 })
    expect((await createWork(details, jpeg)).slug).toBe('two-pomegranates-2')

    const updated = await updateWork(created.slug, { ...details, title: 'Renamed' }, jpeg)
    expect(updated).toMatchObject({ slug: created.slug, title: 'Renamed' })
    expect(await readImage(imageId(created.image.src))).toBeNull()
    expect(await readImage(imageId(updated!.image.src))).not.toBeNull()

    await moveWork(created.slug, -1)
    expect((await readWorks())[0]!.slug).toBe(created.slug)
  })

  it('keeps every change when several arrive at once', async () => {
    const before = await readWorks()
    const { slug: _s, image: _i, ...details } = before[0]!
    await Promise.all([1, 2, 3].map((n) => createWork({ ...details, title: `Batch ${n}` }, jpeg)))
    expect(await readWorks()).toHaveLength(before.length + 3)
  })
})

describe('trash', () => {
  afterEach(() => void vi.useRealTimers())
  const slugs = async () => (await readWorks()).map((work) => work.slug)
  async function add(title: string) {
    const { slug: _s, image: _i, ...details } = (await readWorks())[0]!
    return createWork({ ...details, title }, jpeg)
  }

  it('hides a picture and restores it to the same place', async () => {
    const work = await add('Hidden')
    await add('In front')
    const before = await slugs()
    await trashWork(work.slug)
    expect(await slugs()).toEqual(before.filter((slug) => slug !== work.slug))
    expect((await readTrash()).map(({ slug }) => slug)).toEqual([work.slug])
    expect(await isImagePrivate(imageId(work.image.src))).toBe(true)
    const { slug: _s, image: _i, ...details } = work
    expect(await updateWork(work.slug, details, null)).toBeNull()

    expect(await restoreWork(work.slug)).toEqual(work)
    expect(await slugs()).toEqual(before)
    expect(await readTrash()).toEqual([])
    expect(await isImagePrivate(imageId(work.image.src))).toBe(false)
  })

  it('moves pictures past trashed ones, and keeps trashed addresses taken', async () => {
    const last = await add('Last')
    const middle = await add('Middle')
    const first = await add('First')
    await trashWork(middle.slug)
    await moveWork(first.slug, 1)
    expect((await slugs()).slice(0, 2)).toEqual([last.slug, first.slug])
    expect((await add('Middle')).slug).toBe('middle-2')
    expect((await add('Trash')).slug).toBe('trash-2')
    await restoreWork(middle.slug)
  })

  it('deletes the picture and its file after 30 days, not before', async () => {
    const work = await add('Expiring')
    const kept = await slugs()
    await trashWork(work.slug)
    const day = 86_400_000
    const now = Date.now()
    vi.useFakeTimers({ toFake: ['Date'] })

    vi.setSystemTime(now + 29 * day)
    expect(await purgeTrash()).toBe(0)
    expect(await readTrash()).toHaveLength(1)

    vi.setSystemTime(now + 30 * day + 1000)
    expect(await readTrash()).toEqual([])
    expect(await restoreWork(work.slug)).toBeNull()
    expect(await purgeTrash()).toBe(1)
    expect(await readImage(imageId(work.image.src))).toBeNull()
    expect(await isImagePrivate(imageId(work.image.src))).toBe(false)
    expect(await slugs()).toEqual(kept.filter((slug) => slug !== work.slug))
  })
})

describe('hiding', () => {
  it('hides a picture from visitors only, through edits and the trash', async () => {
    const { slug: _s, image: _i, ...details } = (await readWorks())[0]!
    const { slug, image } = await createWork({ ...details, title: 'Private' }, jpeg)
    const isPublic = async () => (await readWorks()).some((work) => work.slug === slug)

    await setWorkHidden(slug, true)
    expect(await isPublic()).toBe(false)
    expect((await readAllWorks())[0]).toMatchObject({ slug, hidden: true })
    expect(await isImagePrivate(imageId(image.src))).toBe(true)

    await updateWork(slug, { ...details, title: 'Still private' }, null)
    await trashWork(slug)
    await restoreWork(slug)
    expect(await isPublic()).toBe(false)

    await setWorkHidden(slug, false)
    expect(await isPublic()).toBe(true)
    expect(await isImagePrivate(imageId(image.src))).toBe(false)
  })
})
