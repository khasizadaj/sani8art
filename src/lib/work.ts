import { z } from 'zod'
import { borderNames, hexPattern, wallNames, type Hex } from './cell-style'

export const mediums = ['Ink', 'Charcoal', 'Watercolour', 'Gouache', 'Oil'] as const
export const frames = ['oak', 'walnut', 'black', 'white', 'gilt'] as const
export const statuses = ['available', 'reserved', 'sold'] as const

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

export type Work = WorkDetails & { slug: string; image: WorkImage }

export const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100)

export function formatSize(work: Pick<Work, 'widthCm' | 'heightCm'>) {
  return `${work.widthCm} × ${work.heightCm} cm`
}

/** First message per field, for showing next to the inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    errors[issue.path.join('.')] ??= issue.message
  }
  return errors
}
