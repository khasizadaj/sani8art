import { z } from 'zod'
import { borderNames, hexPattern, wallNames, type Hex } from './cell-style'

export const mediums = ['Ink', 'Charcoal', 'Watercolour', 'Gouache', 'Oil'] as const
export const frames = ['oak', 'walnut', 'black', 'white', 'gilt'] as const
export const statuses = ['available', 'reserved', 'sold'] as const

/** The first one is the default. */
export const currencies = ['EUR', 'USD', 'GBP', 'AZN'] as const

export type Currency = (typeof currencies)[number]
export type Medium = (typeof mediums)[number]
export type Frame = (typeof frames)[number]
export type Status = (typeof statuses)[number]

export const statusLabels: Record<Status, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
}

const hexColor = z
  .string()
  .regex(hexPattern, 'Use a colour like #e6001a')
  .transform((value) => value as Hex)

const centimetres = z
  .number('Enter a size in centimetres')
  .positive('Must be more than 0')
  .max(1000, 'Must be 1000 cm or less')

/** What the artist fills in. Shared by the form and by the server. Keys follow form order. */
export const workDetailsSchema = z.object({
  title: z.string().trim().min(1, 'Give the picture a title').max(120, 'Keep it under 120 characters'),
  medium: z.enum(mediums),
  widthCm: centimetres,
  heightCm: centimetres,
  year: z
    .number('Enter a year')
    .int('Enter a whole year')
    .min(1900, 'Enter a year after 1900')
    .max(2100, 'Enter a year before 2100'),
  frame: z.enum(frames),
  status: z.enum(statuses),
  price: z.string().trim().max(40, 'Keep it under 40 characters'),
  currency: z.enum(currencies).optional(),
  description: z.string().trim().max(2000, 'Keep it under 2000 characters'),
  alt: z
    .string()
    .trim()
    .min(1, 'Describe what the picture shows')
    .max(300, 'Keep it under 300 characters'),
  cell: z.object({ background: hexColor.optional(), border: hexColor.optional() }),
})

export const wallSchema = z.object({
  background: z.enum(wallNames).optional(),
  border: z.enum(borderNames).optional(),
})

export type WorkDetails = z.infer<typeof workDetailsSchema>

export type WorkImage = { src: string; width: number; height: number }

/** Hidden pictures are only shown to the artist. */
export type Work = WorkDetails & { slug: string; image: WorkImage; hidden?: boolean }

/** `deletedAt` is an ISO date. */
export type TrashedWork = Work & { deletedAt: string }

/** Deleted pictures can be restored for this long, then they are gone. */
export const TRASH_DAYS = 30

/** Whole days until a trashed picture is deleted for good; 0 or less means its time is up. */
export function trashDaysLeft(deletedAt: string, now = Date.now()) {
  return Math.ceil((Date.parse(deletedAt) - now) / 86_400_000 + TRASH_DAYS)
}

export const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100)

export function formatSize(work: Pick<Work, 'widthCm' | 'heightCm'>) {
  return `${work.widthCm} × ${work.heightCm} cm`
}

export function currencySymbol(currency: Currency) {
  const parts = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
  return parts.formatToParts(0).find(({ type }) => type === 'currency')?.value ?? currency
}

/** Adds the currency to a plain number. Anything else, such as "On request", stays as typed. */
export function formatPrice({ price, currency = currencies[0] }: Pick<Work, 'price' | 'currency'>) {
  const grouped = /^\d{1,3}([ .,]\d{3})+$/.test(price)
  if (!grouped && !/^\d+([.,]\d{1,2})?$/.test(price)) return price
  const amount = Number(grouped ? price.replace(/\D/g, '') : price.replace(',', '.'))
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    trailingZeroDisplay: 'stripIfInteger',
  }).format(amount)
}

/** First message per field, for showing next to the inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    errors[issue.path.join('.')] ??= issue.message
  }
  return errors
}
