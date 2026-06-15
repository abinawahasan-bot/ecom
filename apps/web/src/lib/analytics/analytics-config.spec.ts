import { describe, expect, it } from 'vitest'
import { ANALYTICS_CONFIG } from './analytics-config'

describe('ANALYTICS_CONFIG', () => {
  it('exposes enums', () => {
    expect(ANALYTICS_CONFIG.metrics.length).toBe(8)
    expect(ANALYTICS_CONFIG.periods.length).toBe(6)
    expect(ANALYTICS_CONFIG.channels.length).toBe(7)
    expect(ANALYTICS_CONFIG.devices.length).toBe(3)
    expect(ANALYTICS_CONFIG.goals.length).toBe(6)
  })
  it('validators', () => {
    expect(ANALYTICS_CONFIG.isValidMetric('revenue')).toBe(true)
    expect(ANALYTICS_CONFIG.isValidMetric('xx')).toBe(false)
    expect(ANALYTICS_CONFIG.isValidPeriod('month')).toBe(true)
    expect(ANALYTICS_CONFIG.isValidPeriod('xx')).toBe(false)
    expect(ANALYTICS_CONFIG.isValidChannel('direct')).toBe(true)
    expect(ANALYTICS_CONFIG.isValidChannel('xx')).toBe(false)
    expect(ANALYTICS_CONFIG.isValidDevice('mobile')).toBe(true)
    expect(ANALYTICS_CONFIG.isValidDevice('xx')).toBe(false)
    expect(ANALYTICS_CONFIG.isValidGoal('view_product')).toBe(true)
    expect(ANALYTICS_CONFIG.isValidGoal('xx')).toBe(false)
  })
})
