import { z } from 'zod'
import { Iso8601DateTimeSchema, Iso8601DateSchema } from './primitives'

export const DateRangeSchema = z
  .object({
    from: z.union([Iso8601DateTimeSchema, Iso8601DateSchema]).optional(),
    to: z.union([Iso8601DateTimeSchema, Iso8601DateSchema]).optional(),
  })
  .refine(
    value => {
      if (value.from && value.to) {
        return new Date(value.from) <= new Date(value.to)
      }
      return true
    },
    { message: 'from must be <= to', path: ['to'] },
  )

export const TimeWindowSchema = z.enum([
  'last_1h',
  'last_24h',
  'last_7d',
  'last_30d',
  'last_90d',
  'last_1y',
  'all_time',
])

export function resolveTimeWindow(window: z.infer<typeof TimeWindowSchema>): { from: Date | null; to: Date } {
  const to = new Date()
  switch (window) {
    case 'last_1h':
      return { from: new Date(to.getTime() - 60 * 60_000), to }
    case 'last_24h':
      return { from: new Date(to.getTime() - 24 * 60 * 60_000), to }
    case 'last_7d':
      return { from: new Date(to.getTime() - 7 * 24 * 60 * 60_000), to }
    case 'last_30d':
      return { from: new Date(to.getTime() - 30 * 24 * 60 * 60_000), to }
    case 'last_90d':
      return { from: new Date(to.getTime() - 90 * 24 * 60 * 60_000), to }
    case 'last_1y':
      return { from: new Date(to.getTime() - 365 * 24 * 60 * 60_000), to }
    case 'all_time':
      return { from: null, to }
  }
}
