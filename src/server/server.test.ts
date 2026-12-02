import { describe, expect, it, vi } from 'vitest'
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

const { createWork, deleteWork, moveWork, readImage, readWall, readWorks, slugify, updateWork, writeWall } = await import(
  './works.server'
)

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

  it('creates, replaces the image, reorders and deletes', async () => {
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

    await deleteWork(created.slug)
    expect((await readWorks()).some((work) => work.slug === created.slug)).toBe(false)
    expect(await readImage(imageId(updated!.image.src))).toBeNull()
  })

  it('keeps every change when several arrive at once', async () => {
    const before = await readWorks()
    const { slug: _s, image: _i, ...details } = before[0]!
    await Promise.all([1, 2, 3].map((n) => createWork({ ...details, title: `Batch ${n}` }, jpeg)))
    expect(await readWorks()).toHaveLength(before.length + 3)
  })
})
