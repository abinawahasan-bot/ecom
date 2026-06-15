import { z } from 'zod'

export const UuidSchema = z
  .string()
  .trim()
  .uuid({ message: 'Must be a valid UUID' })
  .transform(v => v.toLowerCase())

export const UuidListSchema = z
  .union([z.string(), z.array(z.string())])
  .transform(value => {
    const list = Array.isArray(value) ? value : value.split(',').map(s => s.trim())
    return z.array(UuidSchema).parse(list)
  })

export const SlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u, 'Must be a URL-safe slug (lowercase letters, digits, hyphens)')

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(320)
  .email('Enter a valid email address')

export const PhoneSchema = z
  .string()
  .trim()
  .min(7)
  .max(32)
  .regex(/^\+?[0-9\s().-]{7,32}$/u, 'Enter a valid phone number (E.164 preferred)')

export const NonEmptyStringSchema = z.string().trim().min(1).max(10_000)

export const Iso8601DateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/u, 'Must be an ISO 8601 date (YYYY-MM-DD)')

export const Iso8601DateTimeSchema = z
  .string()
  .trim()
  .datetime({ offset: true, message: 'Must be an ISO 8601 datetime with timezone offset' })

export const TimezoneSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z_]+(?:\/[A-Za-z_+-]+)*$/u, 'Must be a valid IANA timezone')

export const LocaleSchema = z
  .string()
  .trim()
  .regex(/^[a-z]{2}(-[A-Z]{2})?$/u, 'Must be a valid locale (e.g. en-US)')

export const LocaleListSchema = z
  .union([z.string(), z.array(z.string())])
  .default('en-US')
  .transform(value => {
    const list = Array.isArray(value) ? value : value.split(',').map(s => s.trim())
    return z.array(LocaleSchema).parse(list)
  })

export const RegionSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{2}$/u, 'Must be a 2-letter ISO country code')

export const ISO_4217_CURRENCIES: ReadonlySet<string> = new Set([
  'AED', 'AFN', 'ALL', 'AMD', 'ANG', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN',
  'BAM', 'BBD', 'BDT', 'BGN', 'BHD', 'BIF', 'BMD', 'BND', 'BOB', 'BOV',
  'BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHE', 'CHF',
  'CHW', 'CLF', 'CLP', 'CNY', 'COP', 'COU', 'CRC', 'CUC', 'CUP', 'CVE',
  'CZK', 'DJF', 'DKK', 'DOP', 'DZD', 'EGP', 'ERN', 'ETB', 'EUR', 'FJD',
  'FKP', 'GBP', 'GEL', 'GHS', 'GIP', 'GMD', 'GNF', 'GTQ', 'GYD', 'HKD',
  'HNL', 'HTG', 'HUF', 'IDR', 'ILS', 'INR', 'IQD', 'IRR', 'ISK', 'JMD',
  'JOD', 'JPY', 'KES', 'KGS', 'KHR', 'KMF', 'KPW', 'KRW', 'KWD', 'KYD',
  'KZT', 'LAK', 'LBP', 'LKR', 'LRD', 'LSL', 'LYD', 'MAD', 'MDL', 'MGA',
  'MKD', 'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR', 'MWK', 'MXN', 'MXV',
  'MYR', 'MZN', 'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'OMR', 'PAB',
  'PEN', 'PGK', 'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON', 'RSD', 'RUB',
  'RWF', 'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP', 'SLE', 'SOS',
  'SRD', 'SSP', 'STN', 'SVC', 'SYP', 'SZL', 'THB', 'TJS', 'TMT', 'TND',
  'TOP', 'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX', 'USD', 'USN', 'UYI',
  'UYU', 'UYW', 'UZS', 'VED', 'VES', 'VND', 'VUV', 'WST', 'XAF', 'XCD',
  'XDR', 'XOF', 'XPF', 'YER', 'ZAR', 'ZMW', 'ZWG', 'ZWL',
])

export const CurrencySchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{3}$/u, 'Must be a 3-letter ISO 4217 currency code')
  .refine(code => ISO_4217_CURRENCIES.has(code), 'Unknown ISO 4217 currency code')

export const MoneyAmountSchema = z
  .union([z.number(), z.string()])
  .transform((value, ctx) => {
    const str = typeof value === 'number' ? value.toString() : value.trim()
    if (str.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Amount is required' })
      return z.NEVER
    }
    if (!/^\d{1,15}(\.\d{1,4})?$/u.test(str)) {
      ctx.addIssue({ code: 'custom', message: 'Amount must be a positive decimal with up to 4 fraction digits' })
      return z.NEVER
    }
    const n = Number(str)
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: 'custom', message: 'Amount must be a non-negative number' })
      return z.NEVER
    }
    return str
  })

export const PercentageSchema = z
  .union([z.number(), z.string()])
  .transform((value, ctx) => {
    const n = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      ctx.addIssue({ code: 'custom', message: 'Percentage must be between 0 and 100' })
      return z.NEVER
    }
    return n
  })

export const IpAddressSchema = z
  .string()
  .trim()
  .refine(value => {
    if (value === 'unknown') return true
    return /^(?:\d{1,3}\.){3}\d{1,3}$/u.test(value) || /^[0-9a-f:]+$/iu.test(value)
  }, 'Must be a valid IP address')

export const HttpUrlSchema = z
  .string()
  .trim()
  .refine(
    value => /^https?:\/\//iu.test(value),
    'Must be an http or https URL',
  )
  .pipe(z.string().url({ message: 'Must be a valid URL' }))

export const HttpsUrlSchema = z
  .string()
  .trim()
  .refine(
    value => /^https:\/\//iu.test(value),
    'Must be an https URL',
  )
  .pipe(z.string().url({ message: 'Must be a valid URL' }))

export const ColorHexSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/u, 'Must be a valid hex color')

export const LanguageCodeSchema = z
  .string()
  .trim()
  .regex(/^[a-z]{2,3}(?:-[A-Z]{2})?$/u, 'Must be a valid language code')

export const CountryCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{2}$/u, 'Must be a 2-letter ISO country code')

export const PostalCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(16)
  .regex(/^[A-Za-z0-9\s-]+$/u, 'Must be a valid postal code')

export const BooleanLikeSchema = z
  .union([z.boolean(), z.string(), z.number()])
  .transform((value, ctx) => {
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    const v = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on', 'y'].includes(v)) return true
    if (['false', '0', 'no', 'off', 'n'].includes(v)) return false
    ctx.addIssue({ code: 'custom', message: 'Must be a boolean-like value' })
    return z.NEVER
  })

export const IntegerIdSchema = z
  .union([z.number(), z.string()])
  .transform((value, ctx) => {
    const n = typeof value === 'number' ? value : Number(value)
    if (!Number.isInteger(n) || n <= 0) {
      ctx.addIssue({ code: 'custom', message: 'Must be a positive integer' })
      return z.NEVER
    }
    return n
  })

export const SemVerSchema = z
  .string()
  .trim()
  .regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u, 'Must be a valid semantic version')
