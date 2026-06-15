import { describe, expect, it } from 'vitest'
import {
  computeClickThroughRate,
  computeConversionRate,
  formatAudience,
  formatDate,
  formatDateTime,
  formatPercent,
  formatPlacement,
  formatStatus,
  formatType,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isInWindow,
  isValidAudience,
  isValidColor,
  isValidPlacement,
  isValidStatus,
  isValidType,
  isValidUrl,
  nowIso,
  statusTone,
} from './banner-helpers'

describe('banner-helpers', () => {
  it('generates ids, codes, tokens', () => {
    expect(generateId('x').startsWith('x_')).toBe(true)
    expect(generatePaddedCode('X', 5)).toBe('X-000005')
    const t = generateRandomToken(8)
    expect(t.length).toBe(8)
  })

  it('nowIso returns string', () => {
    expect(typeof nowIso()).toBe('string')
  })

  it('validates enums', () => {
    expect(isValidPlacement('homepage_hero')).toBe(true)
    expect(isValidPlacement('bogus')).toBe(false)
    expect(isValidType('carousel')).toBe(true)
    expect(isValidType('xx')).toBe(false)
    expect(isValidStatus('active')).toBe(true)
    expect(isValidStatus('zz')).toBe(false)
    expect(isValidAudience('vip')).toBe(true)
    expect(isValidAudience('zz')).toBe(false)
  })

  it('validates colors and urls', () => {
    expect(isValidColor('#abcdef')).toBe(true)
    expect(isValidColor('#fff')).toBe(false)
    expect(isValidColor('white')).toBe(false)
    expect(isValidUrl('https://x.com')).toBe(true)
    expect(isValidUrl('/x')).toBe(true)
    expect(isValidUrl('x.com')).toBe(false)
  })

  it('isInWindow', () => {
    const at = '2025-01-10T00:00:00.000Z'
    expect(isInWindow(undefined, undefined, at)).toBe(true)
    expect(isInWindow('2025-01-01', undefined, at)).toBe(true)
    expect(isInWindow(undefined, '2025-01-01', at)).toBe(false)
    expect(isInWindow('2025-01-20', undefined, at)).toBe(false)
  })

  it('formatDate / DateTime fallback em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
  })

  it('status / placement / type / audience formatters and tones', () => {
    expect(formatStatus('active')).toBe('Active')
    expect(formatStatus('archived')).toBe('Archived')
    expect(statusTone('active')).toBe('success')
    expect(statusTone('scheduled')).toBe('info')
    expect(statusTone('paused')).toBe('warning')
    expect(statusTone('expired')).toBe('neutral')
    expect(statusTone('archived')).toBe('neutral')
    expect(statusTone('draft')).toBe('warning')
    expect(formatPlacement('homepage_hero')).toBe('Homepage Hero')
    expect(formatType('flash_sale')).toBe('Flash Sale')
    expect(formatAudience('cart_abandoners')).toBe('Cart Abandoners')
  })

  it('formatPercent clamps', () => {
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(-0.1)).toBe('0%')
    expect(formatPercent(2)).toBe('100%')
  })

  it('CTR and CVR compute correctly', () => {
    expect(computeClickThroughRate(0, 0)).toBe(0)
    expect(computeClickThroughRate(10, 100)).toBe(0.1)
    expect(computeConversionRate(5, 100)).toBe(0.05)
  })
})
