import { describe, expect, it } from 'vitest'
import {
  computeConversionRate,
  computeCpa,
  computeCtr,
  computeRoi,
  formatChannel,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatGoal,
  formatPercent,
  formatStatus,
  formatType,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isInWindow,
  isValidChannel,
  isValidEmail,
  isValidGoal,
  isValidSlug,
  isValidStatus,
  isValidType,
  nowIso,
  statusTone,
} from './campaign-helpers'

describe('campaign-helpers: generators', () => {
  it('generateId prefixes with prefix', () => {
    expect(generateId('cmp').startsWith('cmp_')).toBe(true)
  })
  it('generatePaddedCode pads to width', () => {
    expect(generatePaddedCode('CMP', 5)).toBe('CMP-000005')
    expect(generatePaddedCode('X', 1, 3)).toBe('X-001')
  })
  it('generateRandomToken returns alphanumeric string of length', () => {
    const t = generateRandomToken(8)
    expect(t.length).toBe(8)
    expect(t).toMatch(/^[A-Z0-9]+$/)
  })
  it('nowIso returns ISO string', () => {
    expect(typeof nowIso()).toBe('string')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('campaign-helpers: validators', () => {
  it('validates enums', () => {
    expect(isValidStatus('active')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidChannel('email')).toBe(true)
    expect(isValidChannel('xx')).toBe(false)
    expect(isValidGoal('conversion')).toBe(true)
    expect(isValidGoal('xx')).toBe(false)
    expect(isValidType('product_launch')).toBe(true)
    expect(isValidType('xx')).toBe(false)
  })
  it('validates email and slug', () => {
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('bad')).toBe(false)
    expect(isValidSlug('lowercase_with_under')).toBe(true)
    expect(isValidSlug('Bad')).toBe(false)
  })
})

describe('campaign-helpers: formatters', () => {
  it('formatDate / formatDateTime fallback em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
  })
  it('formatStatus covers all values', () => {
    expect(formatStatus('planning')).toBe('Planning')
    expect(formatStatus('scheduled')).toBe('Scheduled')
    expect(formatStatus('active')).toBe('Active')
    expect(formatStatus('paused')).toBe('Paused')
    expect(formatStatus('completed')).toBe('Completed')
    expect(formatStatus('cancelled')).toBe('Cancelled')
    expect(formatStatus('archived')).toBe('Archived')
  })
  it('formatChannel/Goal/Type capitalize', () => {
    expect(formatChannel('in_app')).toBe('In App')
    expect(formatChannel('email')).toBe('Email')
    expect(formatGoal('reactivation')).toBe('Reactivation')
    expect(formatType('abandoned_cart')).toBe('Abandoned Cart')
    expect(formatType('product_launch')).toBe('Product Launch')
  })
  it('formatPercent clamps to 0-100', () => {
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(-0.1)).toBe('0%')
    expect(formatPercent(2)).toBe('100%')
  })
  it('formatCurrency uses Intl', () => {
    expect(formatCurrency(1000)).toBe('$10.00')
    expect(formatCurrency(1000, 'EUR')).toBe('€10.00')
  })
})

describe('campaign-helpers: statusTone', () => {
  it('maps each status to a tone', () => {
    expect(statusTone('active')).toBe('success')
    expect(statusTone('scheduled')).toBe('info')
    expect(statusTone('paused')).toBe('warning')
    expect(statusTone('cancelled')).toBe('danger')
    expect(statusTone('completed')).toBe('neutral')
    expect(statusTone('archived')).toBe('neutral')
    expect(statusTone('planning')).toBe('warning')
  })
})

describe('campaign-helpers: compute metrics', () => {
  it('computeCtr returns ratio with 0-safety', () => {
    expect(computeCtr(10, 100)).toBe(0.1)
    expect(computeCtr(10, 0)).toBe(0)
  })
  it('computeConversionRate returns ratio with 0-safety', () => {
    expect(computeConversionRate(5, 10)).toBe(0.5)
    expect(computeConversionRate(5, 0)).toBe(0)
  })
  it('computeCpa returns cost per conversion', () => {
    expect(computeCpa(100, 5)).toBe(20)
    expect(computeCpa(100, 0)).toBe(0)
  })
  it('computeRoi returns positive or negative', () => {
    expect(computeRoi(200, 100)).toBe(1)
    expect(computeRoi(50, 100)).toBe(-0.5)
    expect(computeRoi(100, 0)).toBe(0)
  })
})

describe('campaign-helpers: isInWindow', () => {
  it('open window when no end', () => {
    const at = '2025-01-10T00:00:00.000Z'
    expect(isInWindow('2025-01-01', undefined, at)).toBe(true)
  })
  it('within window', () => {
    expect(isInWindow('2025-01-01', '2025-12-31', '2025-06-01T00:00:00.000Z')).toBe(true)
  })
  it('before start returns false', () => {
    expect(isInWindow('2025-02-01', undefined, '2025-01-01T00:00:00.000Z')).toBe(false)
  })
  it('after end returns false', () => {
    expect(isInWindow('2025-01-01', '2025-06-01', '2025-12-31T00:00:00.000Z')).toBe(false)
  })
})
