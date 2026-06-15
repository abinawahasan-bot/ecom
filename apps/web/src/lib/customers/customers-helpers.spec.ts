import { describe, expect, it } from 'vitest'
import { formatActivityType, formatCurrency, formatDate, formatDateTime, formatNumber, formatStatus, formatTier, fullName, generateId, isValidActivityType, isValidStatus, isValidTier, nowIso, statusTone, tierTone, truncate } from './customers-helpers'

describe('customers-helpers: generators', () => {
  it('ids and nowIso', () => {
    expect(generateId('cus').startsWith('cus_')).toBe(true)
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})
describe('customers-helpers: validators', () => {
  it('status / tier / activity', () => {
    expect(isValidStatus('active')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidTier('vip')).toBe(true)
    expect(isValidTier('xx')).toBe(false)
    expect(isValidActivityType('login')).toBe(true)
    expect(isValidActivityType('xx')).toBe(false)
  })
})
describe('customers-helpers: formatters', () => {
  it('format', () => {
    expect(formatStatus('blocked')).toBe('Blocked')
    expect(formatTier('vip')).toBe('Vip')
    expect(formatActivityType('order_placed')).toBe('Order Placed')
  })
  it('tones', () => {
    expect(statusTone('active')).toBe('success')
    expect(statusTone('blocked')).toBe('danger')
    expect(tierTone('vip')).toBe('success')
    expect(tierTone('standard')).toBe('neutral')
  })
  it('currency / date / number / fullName / truncate', () => {
    expect(formatCurrency(150.5)).toBe('$150.50')
    expect(formatNumber(1234)).toBe('1,234')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(fullName({ firstName: 'A', lastName: 'B' })).toBe('A B')
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence', 5).length).toBe(5)
  })
})
