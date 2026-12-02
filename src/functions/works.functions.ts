import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { commissionMessage, commissionSchema } from '~/lib/commission'
import { whatsappLink } from '~/lib/whatsapp'
import { mediums, slugSchema } from '~/lib/work'
import { whatsappNumber } from '~/server/env.server'
import { isAdmin } from '~/server/session.server'
import { readWall, readWorks } from '~/server/works.server'

export const getContact = createServerFn().handler(() => ({ whatsapp: whatsappNumber() }))

/** The saved override, and whether this visitor gets the controls for it. */
export const getWall = createServerFn().handler(async () => ({
  wall: await readWall(),
  canEdit: isAdmin(),
}))

export const listWorks = createServerFn()
  .validator(z.object({ medium: z.enum(mediums).optional(), available: z.boolean().optional() }))
  .handler(async ({ data }) => {
    const works = await readWorks()
    return works.filter(
      (work) =>
        (!data.medium || work.medium === data.medium) &&
        (!data.available || work.status === 'available'),
    )
  })

export const getWork = createServerFn()
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const work = (await readWorks()).find(({ slug }) => slug === data.slug)
    if (!work) throw notFound()
    return work
  })

/** Other pictures to look at: same medium first, then the rest in wall order. */
export const getRelatedWorks = createServerFn()
  .validator(z.object({ slug: slugSchema }))
  .handler(async ({ data }) => {
    const works = await readWorks()
    const medium = works.find(({ slug }) => slug === data.slug)?.medium
    const others = works.filter(({ slug }) => slug !== data.slug)
    return [
      ...others.filter((work) => work.medium === medium),
      ...others.filter((work) => work.medium !== medium),
    ].slice(0, 4)
  })

export const createCommissionLink = createServerFn({ method: 'POST' })
  .validator(commissionSchema)
  .handler(({ data }) => ({ href: whatsappLink(whatsappNumber(), commissionMessage(data)) }))
