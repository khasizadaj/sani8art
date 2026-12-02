import { z } from 'zod'
import { mediums } from './work'

export const commissionSizes = ['Small, up to 30 cm', 'Medium, up to 60 cm', 'Large, up to 100 cm'] as const

/** Keys follow the order of the form, so the first error is the topmost field. */
export const commissionSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, 'Describe what you want drawn')
    .max(1000, 'Keep it under 1000 characters'),
  medium: z.enum(['Not sure yet', ...mediums]),
  size: z.enum(commissionSizes),
  name: z.string().trim().min(1, 'Tell us your name').max(80, 'Keep it under 80 characters'),
  /** Title of a picture the visitor wants something similar to. */
  like: z.string().max(120).optional(),
})

export type Commission = z.infer<typeof commissionSchema>

export function commissionMessage(c: Commission) {
  return [
    `Hello, my name is ${c.name}. I would like to commission a picture.`,
    '',
    c.subject,
    '',
    `Medium: ${c.medium}`,
    `Size: ${c.size}`,
    ...(c.like ? [`Similar to: “${c.like}”`] : []),
  ].join('\n')
}
