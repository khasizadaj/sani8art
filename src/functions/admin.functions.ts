import { notFound } from '@tanstack/react-router'
import { createMiddleware, createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { slugSchema, wallSchema, workDetailsSchema } from '~/lib/work'
import { adminCredentials } from '~/server/env.server'
import { endSession, isAdmin, startSession } from '~/server/session.server'
import {
  createWork,
  moveWork,
  readAllWorks,
  readTrash,
  restoreWork,
  setWorkHidden,
  trashWork,
  updateWork,
  writeWall,
} from '~/server/works.server'

const MAX_IMAGE_BYTES = 4 * 1024 * 1024

/** Server functions are public endpoints, so each one for the artist only checks the login itself. */
const requireAdmin = createMiddleware({ type: 'function' }).server(({ next }) => {
  if (!isAdmin()) throw new Error('You are signed out. Sign in again to save changes.')
  return next()
})

export const getAdminStatus = createServerFn().handler(() => ({
  signedIn: isAdmin(),
  configured: adminCredentials() !== null,
}))

export const signIn = createServerFn({ method: 'POST' })
  .validator(z.object({ password: z.string().max(200) }))
  .handler(async ({ data }) => {
    if (startSession(data.password)) return { ok: true }
    await new Promise((resolve) => setTimeout(resolve, 800)) // slows down guessing
    return { ok: false }
  })

export const signOut = createServerFn({ method: 'POST' }).handler(() => endSession())

/** FormData because of the image: `details` is JSON, `slug` is absent for a new picture. */
export const saveWork = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((form: FormData) => {
    const image = form.get('image')
    const slug = form.get('slug')
    if (image instanceof File && image.size > MAX_IMAGE_BYTES) {
      throw new Error('The image is too large.')
    }
    return {
      slug: slug === null ? null : slugSchema.parse(slug),
      details: workDetailsSchema.parse(JSON.parse(String(form.get('details')))),
      image: image instanceof File ? image : null,
    }
  })
  .handler(async ({ data }) => {
    const bytes = data.image && new Uint8Array(await data.image.arrayBuffer())
    if (data.slug) {
      const work = await updateWork(data.slug, data.details, bytes)
      if (!work) throw notFound()
      return work
    }
    if (!bytes) throw new Error('Choose an image first.')
    return createWork(data.details, bytes)
  })

/** Includes hidden pictures, unlike `listWorks`. */
export const listAllWorks = createServerFn()
  .middleware([requireAdmin])
  .handler(() => readAllWorks())

export const getWorkToEdit = createServerFn()
  .middleware([requireAdmin])
  .validator(z.object({ slug: slugSchema }))
  .handler(async ({ data }) => {
    const work = (await readAllWorks()).find(({ slug }) => slug === data.slug)
    if (!work) throw notFound()
    return work
  })

export const hideWork = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(z.object({ slug: slugSchema, hidden: z.boolean() }))
  .handler(({ data }) => setWorkHidden(data.slug, data.hidden))

/** Moves a picture to the trash. */
export const removeWork = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(z.object({ slug: slugSchema }))
  .handler(({ data }) => trashWork(data.slug))

export const listTrash = createServerFn()
  .middleware([requireAdmin])
  .handler(() => readTrash())

export const putBackWork = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(z.object({ slug: slugSchema }))
  .handler(async ({ data }) => {
    const work = await restoreWork(data.slug)
    if (!work) throw new Error('This picture is no longer in the trash.')
    return work
  })

export const reorderWork = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(z.object({ slug: slugSchema, by: z.union([z.literal(-1), z.literal(1)]) }))
  .handler(({ data }) => moveWork(data.slug, data.by))

/** Colours that override every picture's own, for all visitors. */
export const saveWall = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(wallSchema)
  .handler(({ data }) => writeWall(data))
