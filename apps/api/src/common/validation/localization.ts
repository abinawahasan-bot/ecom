import { z } from 'zod'
import { LocaleSchema, CurrencySchema, RegionSchema, TimezoneSchema, LanguageCodeSchema } from './primitives'

export const UserAgentSchema = z
  .string()
  .trim()
  .min(1)
  .max(512)
  .optional()

export const AcceptLanguageHeaderSchema = z
  .string()
  .trim()
  .max(512)
  .transform(value => {
    const tags = value.split(',').map(part => {
      const [tag, ...params] = part.trim().split(';').map(s => s.trim())
      const qualityParam = params.find(p => p.startsWith('q='))
      const quality = qualityParam ? Number(qualityParam.slice(2)) : 1
      return { tag: tag ?? '', quality: Number.isFinite(quality) ? quality : 1 }
    })
    return tags.filter(t => t.tag.length > 0).sort((a, b) => b.quality - a.quality).map(t => t.tag)
  })
  .optional()

export const LocalizationSchema = z.object({
  locale: LocaleSchema.optional(),
  language: LanguageCodeSchema.optional(),
  region: RegionSchema.optional(),
  currency: CurrencySchema.optional(),
  timezone: TimezoneSchema.optional(),
})

export type Localization = z.infer<typeof LocalizationSchema>
