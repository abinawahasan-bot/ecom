import { describe, expect, it } from 'vitest'
import {
  changeDirection,
  changeTone,
  formatChannel,
  formatCurrency,
  formatDate,
  formatDelta,
  formatDevice,
  formatGoal,
  formatMetric,
  formatNumber,
  formatPercent,
  formatPeriod,
  generateId,
  generatePaddedCode,
  isValidChannel,
  isValidDevice,
  isValidGoal,
  isValidMetric,
  isValidPeriod,
  nowIso,
  truncate,
} from './analytics-helpers'

describe('analytics-helpers: generators', () => {
  it('ids and codes', () => {
    expect(generateId('kpi').startsWith('kpi_')).toBe(true)
    expect(generatePaddedCode('KPI', 3, 6)).toBe('KPI-000003')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('analytics-helpers: validators', () => {
  it('metric / period / channel / device / goal', () => {
    expect(isValidMetric('revenue')).toBe(true)
    expect(isValidMetric('xx')).toBe(false)
    expect(isValidPeriod('month')).toBe(true)
    expect(isValidPeriod('xx')).toBe(false)
    expect(isValidChannel('direct')).toBe(true)
    expect(isValidChannel('xx')).toBe(false)
    expect(isValidDevice('mobile')).toBe(true)
    expect(isValidDevice('xx')).toBe(false)
    expect(isValidGoal('add_to_cart')).toBe(true)
    expect(isValidGoal('xx')).toBe(false)
  })
})

describe('analytics-helpers: formatters', () => {
  it('format metric / period / channel / device / goal', () => {
    expect(formatMetric('revenue')).toBe('Revenue')
    expect(formatMetric('avg_order_value')).toBe('Avg Order Value')
    expect(formatPeriod('month')).toBe('Month')
    expect(formatChannel('organic')).toBe('Organic')
    expect(formatDevice('mobile')).toBe('Mobile')
    expect(formatGoal('begin_checkout')).toBe('Begin Checkout')
  })
  it('numbers / currency / percent / delta', () => {
    expect(formatNumber(1500)).toBe('1,500')
    expect(formatCurrency(1500)).toBe('$1,500')
    expect(formatCurrency(1500.5, 'EUR')).toBe('€1,501')
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(0)).toBe('0%')
    expect(formatDelta(0.1)).toBe('+10.0%')
    expect(formatDelta(-0.05)).toBe('-5.0%')
  })
  it('changeTone and direction', () => {
    expect(changeTone(0.1)).toBe('success')
    expect(changeTone(0.02)).toBe('info')
    expect(changeTone(0)).toBe('neutral')
    expect(changeTone(-0.02)).toBe('warning')
    expect(changeTone(-0.1)).toBe('danger')
    expect(changeDirection(0.1)).toBe('up')
    expect(changeDirection(0)).toBe('flat')
    expect(changeDirection(-0.1)).toBe('down')
  })
  it('formatDate / truncate', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence', 5).length).toBe(5)
  })
})
