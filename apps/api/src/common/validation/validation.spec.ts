import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { ZodValidationPipe } from '../pipes/zod-validation.pipe'
import {
  UuidSchema,
  EmailSchema,
  SlugSchema,
  MoneyAmountSchema,
  CurrencySchema,
  LocaleSchema,
  ColorHexSchema,
  HttpUrlSchema,
  SemVerSchema,
  BooleanLikeSchema,
  PercentageSchema,
  PostalCodeSchema,
  PhoneSchema,
} from '../validation/primitives'

describe('primitives', () => {
  describe('UuidSchema', () => {
    it('accepts a lowercase UUID and normalizes to lowercase', () => {
      const result = UuidSchema.parse('A1B2C3D4-E5F6-7890-ABCD-EF1234567890')
      expect(result).toBe('a1b2c3d4-e5f6-7890-abcd-ef1234567890')
    })
    it('rejects an invalid UUID', () => {
      expect(UuidSchema.safeParse('not-a-uuid').success).toBe(false)
    })
  })

  describe('EmailSchema', () => {
    it('normalizes email to lowercase and trims', () => {
      const result = EmailSchema.parse('  USER@Example.COM  ')
      expect(result).toBe('user@example.com')
    })
    it('rejects malformed email', () => {
      expect(EmailSchema.safeParse('not-an-email').success).toBe(false)
    })
  })

  describe('SlugSchema', () => {
    it.each([
      'meridian-coat',
      'a',
      'a1-b2-c3',
      'ten-y-12',
    ])('accepts %s', slug => {
      expect(SlugSchema.safeParse(slug).success).toBe(true)
    })
    it.each(['Meridian', 'meridian_coat', '-leading-hyphen', 'trailing-hyphen-', 'with spaces'])(
      'rejects %s',
      slug => {
        expect(SlugSchema.safeParse(slug).success).toBe(false)
      },
    )
  })

  describe('MoneyAmountSchema', () => {
    it('accepts positive decimals with up to 4 fraction digits', () => {
      expect(MoneyAmountSchema.parse('10')).toBe('10')
      expect(MoneyAmountSchema.parse('10.5')).toBe('10.5')
      expect(MoneyAmountSchema.parse('10.5555')).toBe('10.5555')
    })
    it('rejects more than 4 fraction digits', () => {
      expect(MoneyAmountSchema.safeParse('10.55555').success).toBe(false)
    })
    it('rejects negative amounts', () => {
      expect(MoneyAmountSchema.safeParse('-10').success).toBe(false)
    })
  })

  describe('CurrencySchema', () => {
    it.each(['USD', 'EUR', 'JPY'])('accepts %s', c => {
      expect(CurrencySchema.safeParse(c).success).toBe(true)
    })
    it.each(['usd', 'US', 'DOLLAR'])('rejects %s', c => {
      expect(CurrencySchema.safeParse(c).success).toBe(false)
    })
  })

  describe('LocaleSchema', () => {
    it.each(['en', 'en-US', 'fr-FR'])('accepts %s', l => {
      expect(LocaleSchema.safeParse(l).success).toBe(true)
    })
    it.each(['EN-US', 'en_US', 'english'])('rejects %s', l => {
      expect(LocaleSchema.safeParse(l).success).toBe(false)
    })
  })

  describe('ColorHexSchema', () => {
    it.each(['#fff', '#FF00FF', '#11223344'])('accepts %s', c => {
      expect(ColorHexSchema.safeParse(c).success).toBe(true)
    })
    it('rejects named colors', () => {
      expect(ColorHexSchema.safeParse('red').success).toBe(false)
    })
  })

  describe('HttpUrlSchema', () => {
    it('accepts http and https', () => {
      expect(HttpUrlSchema.safeParse('https://example.com').success).toBe(true)
      expect(HttpUrlSchema.safeParse('http://example.com').success).toBe(true)
    })
    it('rejects ftp', () => {
      expect(HttpUrlSchema.safeParse('ftp://example.com').success).toBe(false)
    })
  })

  describe('SemVerSchema', () => {
    it.each(['1.0.0', '1.0.0-beta.1', '2.1.3+build.42'])('accepts %s', v => {
      expect(SemVerSchema.safeParse(v).success).toBe(true)
    })
  })

  describe('BooleanLikeSchema', () => {
    it.each([
      [true, true],
      [false, false],
      ['true', true],
      ['false', false],
      ['1', true],
      ['0', false],
      [1, true],
      [0, false],
    ])('coerces %s to %s', (input, expected) => {
      expect(BooleanLikeSchema.parse(input)).toBe(expected)
    })
    it('rejects garbage', () => {
      expect(BooleanLikeSchema.safeParse('maybe').success).toBe(false)
    })
  })

  describe('PercentageSchema', () => {
    it('accepts values in [0, 100]', () => {
      expect(PercentageSchema.parse('50')).toBe(50)
      expect(PercentageSchema.parse(0)).toBe(0)
      expect(PercentageSchema.parse(100)).toBe(100)
    })
    it('rejects out of range', () => {
      expect(PercentageSchema.safeParse(101).success).toBe(false)
      expect(PercentageSchema.safeParse(-1).success).toBe(false)
    })
  })

  describe('PostalCodeSchema', () => {
    it.each(['94110', 'SW1A 1AA', '100-0001'])('accepts %s', p => {
      expect(PostalCodeSchema.safeParse(p).success).toBe(true)
    })
  })

  describe('PhoneSchema', () => {
    it.each(['+14155551234', '+44 20 7946 0958', '(415) 555-1234'])('accepts %s', p => {
      expect(PhoneSchema.safeParse(p).success).toBe(true)
    })
  })
})

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(
    z.object({
      email: z.string().email(),
      age: z.number().int().min(0),
    }),
  )

  it('passes through valid input', () => {
    const out = pipe.transform({ email: 'a@b.com', age: 5 }, { type: 'body' })
    expect(out).toEqual({ email: 'a@b.com', age: 5 })
  })

  it('throws ValidationError on invalid input with field details', () => {
    try {
      pipe.transform({ email: 'not-email', age: -1 }, { type: 'body' })
      expect.fail('expected throw')
    } catch (err) {
      expect((err as Error).name).toBe('ValidationError')
      const code = (err as { code: string }).code
      expect(code).toBe('VALIDATION_FAILED')
      const context = (err as { context: { errors: Array<{ path: string; code: string }> } }).context
      expect(context.errors).toHaveLength(2)
      expect(context.errors[0]?.path).toBe('email')
    }
  })

  it('skips validation for custom metadata type', () => {
    const out = pipe.transform({ any: 'thing' }, { type: 'custom' })
    expect(out).toEqual({ any: 'thing' })
  })

  it('supports abortEarly option', () => {
    const strict = new ZodValidationPipe(
      z.object({ a: z.string(), b: z.string(), c: z.string() }),
      { abortEarly: true },
    )
    try {
      strict.transform({ a: 1, b: 2, c: 3 }, { type: 'body' })
      expect.fail('expected throw')
    } catch (err) {
      const context = (err as { context: { errors: unknown[] } }).context
      expect(context.errors).toHaveLength(1)
    }
  })
})
