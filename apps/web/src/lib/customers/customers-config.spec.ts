import { describe, expect, it } from 'vitest'
import { CUSTOMERS_CONFIG } from './customers-config'

describe('CUSTOMERS_CONFIG', () => {
  it('exposes enums', () => {
    expect(CUSTOMERS_CONFIG.statuses.length).toBe(4)
    expect(CUSTOMERS_CONFIG.tiers.length).toBe(5)
    expect(CUSTOMERS_CONFIG.activityTypes.length).toBe(10)
  })
  it('validators', () => {
    expect(CUSTOMERS_CONFIG.isValidStatus('active')).toBe(true)
    expect(CUSTOMERS_CONFIG.isValidStatus('xx')).toBe(false)
    expect(CUSTOMERS_CONFIG.isValidTier('vip')).toBe(true)
    expect(CUSTOMERS_CONFIG.isValidTier('xx')).toBe(false)
    expect(CUSTOMERS_CONFIG.isValidActivityType('login')).toBe(true)
    expect(CUSTOMERS_CONFIG.isValidActivityType('xx')).toBe(false)
  })
  it('transitions', () => {
    expect(CUSTOMERS_CONFIG.allowedStatusTransitions['active']).toContain('inactive')
    expect(CUSTOMERS_CONFIG.allowedStatusTransitions['blocked']).toContain('active')
    expect(CUSTOMERS_CONFIG.allowedStatusTransitions['inactive']).toContain('active')
    expect(CUSTOMERS_CONFIG.allowedStatusTransitions['pending']).toContain('active')
  })
})
