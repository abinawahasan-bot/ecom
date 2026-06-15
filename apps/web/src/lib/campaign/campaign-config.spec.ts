import { describe, expect, it } from 'vitest'
import { CAMPAIGN_CONFIG } from './campaign-config'

describe('CAMPAIGN_CONFIG', () => {
  it('exposes all expected enums', () => {
    expect(CAMPAIGN_CONFIG.statuses.length).toBe(7)
    expect(CAMPAIGN_CONFIG.channels.length).toBe(9)
    expect(CAMPAIGN_CONFIG.goals.length).toBe(6)
    expect(CAMPAIGN_CONFIG.types.length).toBe(10)
  })

  it('validates status, channel, goal, type', () => {
    expect(CAMPAIGN_CONFIG.isValidStatus('active')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidStatus('xx')).toBe(false)
    expect(CAMPAIGN_CONFIG.isValidChannel('email')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidChannel('xx')).toBe(false)
    expect(CAMPAIGN_CONFIG.isValidGoal('conversion')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidGoal('xx')).toBe(false)
    expect(CAMPAIGN_CONFIG.isValidType('product_launch')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidType('xx')).toBe(false)
  })

  it('validates email and slug', () => {
    expect(CAMPAIGN_CONFIG.isValidEmail('a@b.co')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidEmail('bad')).toBe(false)
    expect(CAMPAIGN_CONFIG.isValidSlug('lowercase_with_under')).toBe(true)
    expect(CAMPAIGN_CONFIG.isValidSlug('Bad')).toBe(false)
    expect(CAMPAIGN_CONFIG.isValidSlug('has space')).toBe(false)
  })

  it('exposes limits and defaults', () => {
    expect(CAMPAIGN_CONFIG.maxNameLength).toBeGreaterThan(0)
    expect(CAMPAIGN_CONFIG.maxDescriptionLength).toBeGreaterThan(0)
    expect(CAMPAIGN_CONFIG.maxUtmLength).toBeGreaterThan(0)
    expect(CAMPAIGN_CONFIG.minBudgetCents).toBe(0)
    expect(CAMPAIGN_CONFIG.maxBudgetCents).toBeGreaterThan(0)
    expect(CAMPAIGN_CONFIG.maxTagsPerCampaign).toBeGreaterThan(0)
  })
})
