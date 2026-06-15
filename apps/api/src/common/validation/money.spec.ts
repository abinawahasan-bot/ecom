import { describe, it, expect } from 'vitest'
import {
  formatMoney,
  sumMoney,
  toMinorUnits,
  fromMinorUnits,
  MoneySchema,
} from './money'

describe('money utilities', () => {
  describe('formatMoney', () => {
    it('formats money with amount and currency', () => {
      expect(formatMoney({ amount: '10.5', currency: 'USD' })).toBe('10.5 USD')
    })
  })

  describe('sumMoney', () => {
    it('adds two values in the same currency', () => {
      const result = sumMoney({ amount: '10.5', currency: 'USD' }, { amount: '5.25', currency: 'USD' })
      expect(result).toEqual({ amount: '15.75', currency: 'USD' })
    })

    it('throws on currency mismatch', () => {
      expect(() => sumMoney({ amount: '10', currency: 'USD' }, { amount: '10', currency: 'EUR' })).toThrow(/Cannot sum/)
    })

    it('handles large values via BigInt', () => {
      const result = sumMoney(
        { amount: '999999999999999.99', currency: 'USD' },
        { amount: '0.01', currency: 'USD' },
      )
      expect(result).toEqual({ amount: '1000000000000000', currency: 'USD' })
    })
  })

  describe('toMinorUnits', () => {
    it('converts USD (2 digits)', () => {
      expect(toMinorUnits('10.5', 'USD')).toBe('1050')
      expect(toMinorUnits('10', 'USD')).toBe('1000')
      expect(toMinorUnits('0', 'USD')).toBe('0')
    })

    it('pads short fractions for USD', () => {
      expect(toMinorUnits('0.5', 'USD')).toBe('50')
      expect(toMinorUnits('0.05', 'USD')).toBe('5')
    })

    it('handles JPY with 0 minor digits', () => {
      expect(toMinorUnits('100', 'JPY')).toBe('100')
      expect(toMinorUnits('100.5', 'JPY')).toBe('100')
    })

    it('handles BHD/KWD/JOD with 3 minor digits', () => {
      expect(toMinorUnits('1', 'BHD')).toBe('1000')
      expect(toMinorUnits('1.234', 'BHD')).toBe('1234')
    })

    it('defaults to 2 digits for unknown currencies', () => {
      expect(toMinorUnits('1', 'XYZ')).toBe('100')
    })

    it('accepts a number input', () => {
      expect(toMinorUnits(5.5, 'USD')).toBe('550')
    })
  })

  describe('fromMinorUnits', () => {
    it('converts USD minor to major', () => {
      expect(fromMinorUnits('1050', 'USD')).toBe('10.5')
      expect(fromMinorUnits('1000', 'USD')).toBe('10')
    })

    it('omits fraction when it is all zeros', () => {
      expect(fromMinorUnits('1000', 'USD')).toBe('10')
      expect(fromMinorUnits('100', 'JPY')).toBe('100')
    })

    it('handles JPY (0 digits)', () => {
      expect(fromMinorUnits('100', 'JPY')).toBe('100')
    })

    it('handles BHD (3 digits)', () => {
      expect(fromMinorUnits('1234', 'BHD')).toBe('1.234')
    })

    it('round-trips with toMinorUnits', () => {
      const original = '1234.56'
      const minor = toMinorUnits(original, 'USD')
      expect(fromMinorUnits(minor, 'USD')).toBe(original)
    })
  })

  describe('MoneySchema', () => {
    it('parses a valid money object', () => {
      const result = MoneySchema.parse({ amount: '10.50', currency: 'USD' })
      expect(result).toEqual({ amount: '10.50', currency: 'USD' })
    })

    it('rejects an unknown currency', () => {
      expect(MoneySchema.safeParse({ amount: '10', currency: 'XYZ' }).success).toBe(false)
    })

    it('rejects negative amounts', () => {
      expect(MoneySchema.safeParse({ amount: '-10', currency: 'USD' }).success).toBe(false)
    })
  })
})
