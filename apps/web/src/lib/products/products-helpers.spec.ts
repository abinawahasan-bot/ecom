import { describe, expect, it } from 'vitest'
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatStatus, formatType, formatVisibility, generateId, generateSlug, isValidStatus, isValidType, isValidVisibility, nowIso, statusTone, truncate, visibilityTone } from './products-helpers'

describe('products-helpers: generators', () => {
  it('ids, slug, nowIso', () => {
    expect(generateId('prd').startsWith('prd_')).toBe(true)
    expect(generateSlug('Hello World!')).toBe('hello-world')
    expect(generateSlug('  Trim & Lower  ')).toBe('trim-lower')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})
describe('products-helpers: validators', () => {
  it('status / visibility / type', () => {
    expect(isValidStatus('active')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidVisibility('visible')).toBe(true)
    expect(isValidVisibility('xx')).toBe(false)
    expect(isValidType('physical')).toBe(true)
    expect(isValidType('xx')).toBe(false)
  })
})
describe('products-helpers: formatters', () => {
  it('format', () => {
    expect(formatStatus('out_of_stock')).toBe('Out Of Stock')
    expect(formatVisibility('catalog_only')).toBe('Catalog Only')
    expect(formatType('subscription')).toBe('Subscription')
  })
  it('tones', () => {
    expect(statusTone('active')).toBe('success')
    expect(statusTone('discontinued')).toBe('danger')
    expect(visibilityTone('visible')).toBe('success')
    expect(visibilityTone('hidden')).toBe('warning')
  })
  it('currency / date / number / truncate', () => {
    expect(formatCurrency(150.5)).toBe('$150.50')
    expect(formatCurrency(150, 'EUR')).toBe('€150.00')
    expect(formatNumber(1234)).toBe('1,234')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence', 5).length).toBe(5)
  })
})
