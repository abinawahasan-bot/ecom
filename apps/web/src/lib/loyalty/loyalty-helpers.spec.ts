import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  daysBetween,
  formatCurrencyAmount,
  formatDate,
  formatDateTime,
  formatPoints,
  generateId,
  generateRedemptionCode,
  generateReferralCode,
  isExpired,
  isValidCurrency,
  isValidEmail,
  pointsFromSpend,
  redemptionStatusLabel,
  redemptionStatusTone,
  rewardTypeLabel,
  sourceLabel,
  tierMeetsRequirement,
  tierName,
  tierRank,
  transactionTypeLabel,
  transactionTypeSign,
  transactionTypeTone,
} from './loyalty-helpers'

describe('loyalty-helpers: ID generation', () => {
  it('generateId returns prefixed id with timestamp', () => {
    const id = generateId('test')
    expect(id).toMatch(/^test_/)
    expect(id.length).toBeGreaterThan(10)
  })

  it('generateReferralCode returns uppercase alphanumeric', () => {
    const code = generateReferralCode(8)
    expect(code).toHaveLength(8)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/)
  })

  it('generateRedemptionCode returns formatted code', () => {
    const code = generateRedemptionCode(10)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/)
  })

  it('generateRedemptionCode respects custom length', () => {
    const code = generateRedemptionCode(15)
    const parts = code.split('-')
    expect(parts.every((p) => p.length === 5)).toBe(true)
  })
})

describe('loyalty-helpers: date utils', () => {
  it('addDays adds days', () => {
    expect(addDays('2025-01-01T00:00:00Z', 7)).toBe('2025-01-08T00:00:00.000Z')
  })

  it('addMonths adds months', () => {
    expect(addMonths('2025-01-01T00:00:00Z', 3)).toBe('2025-04-01T00:00:00.000Z')
  })

  it('daysBetween computes whole-day diff', () => {
    expect(daysBetween('2025-01-01T00:00:00Z', '2025-01-11T00:00:00Z')).toBe(10)
  })

  it('isExpired returns true when past expiry', () => {
    expect(isExpired('2024-01-01T00:00:00Z', '2025-01-01T00:00:00Z')).toBe(true)
  })

  it('isExpired returns false when before expiry', () => {
    expect(isExpired('2026-01-01T00:00:00Z', '2025-01-01T00:00:00Z')).toBe(false)
  })

  it('isExpired returns false when undefined', () => {
    expect(isExpired(undefined, '2025-01-01T00:00:00Z')).toBe(false)
  })
})

describe('loyalty-helpers: validators', () => {
  it('isValidEmail accepts valid emails', () => {
    expect(isValidEmail('user' + '@' + 'example.com')).toBe(true)
  })

  it('isValidEmail rejects invalid emails', () => {
    expect(isValidEmail('not-an-email')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('')).toBe(false)
  })

  it('isValidCurrency supports all 8 currencies', () => {
    expect(isValidCurrency('USD')).toBe(true)
    expect(isValidCurrency('EUR')).toBe(true)
    expect(isValidCurrency('JPY')).toBe(true)
    expect(isValidCurrency('IDR')).toBe(true)
    expect(isValidCurrency('XYZ')).toBe(false)
  })
})

describe('loyalty-helpers: formatters', () => {
  it('formatPoints rounds and uses thousands separator', () => {
    expect(formatPoints(1000)).toBe('1,000')
    expect(formatPoints(1000.7)).toBe('1,000')
    expect(formatPoints(-5)).toBe('0')
  })

  it('formatCurrencyAmount handles zero-decimal currencies', () => {
    expect(formatCurrencyAmount(1000, 'JPY')).toBe('¥1,000')
    expect(formatCurrencyAmount(100000, 'IDR')).toMatch(/IDR\s*100,000/)
  })

  it('formatCurrencyAmount handles decimal currencies', () => {
    expect(formatCurrencyAmount(1000, 'USD')).toBe('$10.00')
  })

  it('formatDate returns em-dash for undefined/invalid', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
  })

  it('formatDate returns formatted date', () => {
    expect(formatDate('2025-01-15T00:00:00Z')).toMatch(/Jan/)
    expect(formatDate('2025-01-15T00:00:00Z')).toMatch(/2025/)
  })

  it('formatDateTime includes time', () => {
    expect(formatDateTime('2025-01-15T14:30:00Z')).toMatch(/\d+:\d+/)
  })
})

describe('loyalty-helpers: tier utilities', () => {
  it('tierRank returns 1-4', () => {
    expect(tierRank('bronze')).toBe(1)
    expect(tierRank('silver')).toBe(2)
    expect(tierRank('gold')).toBe(3)
    expect(tierRank('platinum')).toBe(4)
  })

  it('tierName returns display name', () => {
    expect(tierName('bronze')).toBe('Bronze')
    expect(tierName('platinum')).toBe('Platinum')
  })

  it('tierMeetsRequirement returns true when current >= required', () => {
    expect(tierMeetsRequirement('gold', 'silver')).toBe(true)
    expect(tierMeetsRequirement('platinum', 'gold')).toBe(true)
    expect(tierMeetsRequirement('bronze', 'gold')).toBe(false)
  })

  it('tierMeetsRequirement returns true when no requirement', () => {
    expect(tierMeetsRequirement('bronze', undefined)).toBe(true)
  })
})

describe('loyalty-helpers: type/label/tone', () => {
  it('rewardTypeLabel returns readable label', () => {
    expect(rewardTypeLabel('discount_percentage')).toBe('Discount')
    expect(rewardTypeLabel('free_shipping')).toBe('Free Shipping')
    expect(rewardTypeLabel('gift_card')).toBe('Gift Card')
  })

  it('transactionTypeLabel returns readable label', () => {
    expect(transactionTypeLabel('earn')).toBe('Earned')
    expect(transactionTypeLabel('redeem')).toBe('Redeemed')
    expect(transactionTypeLabel('expire')).toBe('Expired')
  })

  it('transactionTypeSign returns 1 for earn, -1 for redeem/expire', () => {
    expect(transactionTypeSign('earn')).toBe(1)
    expect(transactionTypeSign('redeem')).toBe(-1)
    expect(transactionTypeSign('expire')).toBe(-1)
  })

  it('transactionTypeTone returns appropriate tone', () => {
    expect(transactionTypeTone('earn')).toBe('success')
    expect(transactionTypeTone('redeem')).toBe('info')
    expect(transactionTypeTone('expire')).toBe('warning')
  })

  it('redemptionStatusLabel and tone work for all 4 statuses', () => {
    expect(redemptionStatusLabel('pending')).toBe('Pending')
    expect(redemptionStatusLabel('fulfilled')).toBe('Fulfilled')
    expect(redemptionStatusLabel('expired')).toBe('Expired')
    expect(redemptionStatusLabel('cancelled')).toBe('Cancelled')
    expect(redemptionStatusTone('pending')).toBe('info')
    expect(redemptionStatusTone('fulfilled')).toBe('success')
    expect(redemptionStatusTone('expired')).toBe('warning')
    expect(redemptionStatusTone('cancelled')).toBe('danger')
  })

  it('sourceLabel returns readable label', () => {
    expect(sourceLabel('order')).toBe('Order')
    expect(sourceLabel('birthday')).toBe('Birthday Bonus')
    expect(sourceLabel('admin_adjustment')).toBe('Admin Adjustment')
  })
})

describe('loyalty-helpers: points math', () => {
  it('pointsFromSpend multiplies and rounds', () => {
    expect(pointsFromSpend(10000, 1, 1)).toBe(100)
    expect(pointsFromSpend(10000, 1.5, 1)).toBe(150)
    expect(pointsFromSpend(9999, 1, 1)).toBe(99)
  })

  it('pointsFromSpend supports zero amounts', () => {
    expect(pointsFromSpend(0, 1, 1)).toBe(0)
  })
})
