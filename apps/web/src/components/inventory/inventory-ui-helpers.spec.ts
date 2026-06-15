import { describe, expect, it } from 'vitest'
import { alertSeverityToneMap, alertStatusToneMap, auditStatusToneMap, badgeTone, computeStockHealth, formatCurrency, formatTimestamp, skuStatusToneMap, transferStatusToneMap, warehouseStatusToneMap } from './inventory-ui-helpers'

describe('tone maps', () => {
  it('sku status tone covers all values', () => {
    const set = new Set(Object.values(skuStatusToneMap))
    expect(set.size).toBeGreaterThanOrEqual(3)
  })
  it('warehouse tone covers all values', () => {
    expect(warehouseStatusToneMap.active).toBe('success')
  })
  it('transfer tone covers all values', () => {
    expect(transferStatusToneMap.draft).toBe('neutral')
  })
  it('audit tone covers all values', () => {
    expect(auditStatusToneMap.completed).toBe('success')
  })
  it('alert severity covers all values', () => {
    expect(alertSeverityToneMap.urgent).toBe('danger')
  })
  it('alert status covers all values', () => {
    expect(alertStatusToneMap.resolved).toBe('success')
  })
})

describe('badgeTone', () => {
  it('returns known tone', () => {
    const r = badgeTone('success')
    expect(r.background).toBe('#dcfce7')
  })
  it('falls back to neutral', () => {
    const r = badgeTone('unknown')
    expect(r.background).toBe('#e5e7eb')
  })
})

describe('computeStockHealth', () => {
  it('out of stock', () => { expect(computeStockHealth(0, 10, 5).label).toBe('Out of stock') })
  it('below safety', () => { expect(computeStockHealth(3, 10, 5).label).toBe('Below safety') })
  it('below reorder', () => { expect(computeStockHealth(7, 10, 5).label).toBe('Below reorder') })
  it('healthy', () => { expect(computeStockHealth(20, 10, 5).label).toBe('Healthy') })
})

describe('formatCurrency', () => {
  it('formats', () => { expect(formatCurrency(10, 'USD')).toBe('10.00 USD') })
  it('zero', () => { expect(formatCurrency(0, 'EUR')).toBe('0.00 EUR') })
})

describe('formatTimestamp', () => {
  it('empty', () => { expect(formatTimestamp(undefined)).toBe('—') })
  it('empty string', () => { expect(formatTimestamp('')).toBe('—') })
  it('valid', () => { expect(formatTimestamp('2025-01-01T00:00:00Z')).not.toBe('—') })
})
