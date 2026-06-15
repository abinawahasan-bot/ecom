import { describe, expect, it } from 'vitest'
import {
  TIER_DEFINITIONS,
  getAllTierDefinitions,
  getLoyaltyConfig,
  getNextTier,
  getTierByThreshold,
  getTierDefinition,
} from './loyalty-config'

describe('loyalty-config', () => {
  it('exposes 4 tier definitions in ascending order', () => {
    expect(TIER_DEFINITIONS).toHaveLength(4)
    expect(TIER_DEFINITIONS.map((t) => t.id)).toEqual(['bronze', 'silver', 'gold', 'platinum'])
    expect(TIER_DEFINITIONS.map((t) => t.rank)).toEqual([1, 2, 3, 4])
    for (let i = 1; i < TIER_DEFINITIONS.length; i++) {
      expect(TIER_DEFINITIONS[i]!.threshold).toBeGreaterThan(TIER_DEFINITIONS[i - 1]!.threshold)
    }
  })

  it('tier definitions have required fields', () => {
    for (const tier of TIER_DEFINITIONS) {
      expect(tier.name).toBeTruthy()
      expect(tier.description).toBeTruthy()
      expect(tier.iconName).toMatch(/award|medal|trophy|crown/)
      expect(tier.perks.length).toBeGreaterThan(0)
      expect(tier.multiplier).toBeGreaterThanOrEqual(1)
      expect(tier.birthdayDiscountPercent).toBeGreaterThan(0)
    }
  })

  it('platinum has the highest multiplier (2x)', () => {
    const platinum = getTierDefinition('platinum')
    expect(platinum.multiplier).toBe(2)
    expect(platinum.concierge).toBe(true)
    expect(platinum.exclusiveDrops).toBe(true)
    expect(platinum.freeReturns).toBe(true)
  })

  it('bronze has 1x multiplier and minimal perks', () => {
    const bronze = getTierDefinition('bronze')
    expect(bronze.multiplier).toBe(1)
    expect(bronze.concierge).toBe(false)
    expect(bronze.prioritySupport).toBe(false)
    expect(bronze.freeReturns).toBe(false)
  })

  it('getTierDefinition returns the correct tier', () => {
    expect(getTierDefinition('bronze').id).toBe('bronze')
    expect(getTierDefinition('silver').id).toBe('silver')
    expect(getTierDefinition('gold').id).toBe('gold')
    expect(getTierDefinition('platinum').id).toBe('platinum')
  })

  it('getAllTierDefinitions returns a copy', () => {
    const result = getAllTierDefinitions()
    expect(result).toHaveLength(4)
  })

  it('getTierByThreshold evaluates correctly', () => {
    expect(getTierByThreshold(0).id).toBe('bronze')
    expect(getTierByThreshold(499).id).toBe('bronze')
    expect(getTierByThreshold(500).id).toBe('silver')
    expect(getTierByThreshold(1999).id).toBe('silver')
    expect(getTierByThreshold(2000).id).toBe('gold')
    expect(getTierByThreshold(4999).id).toBe('gold')
    expect(getTierByThreshold(5000).id).toBe('platinum')
    expect(getTierByThreshold(100000).id).toBe('platinum')
  })

  it('getNextTier returns next tier or null at top', () => {
    expect(getNextTier('bronze')?.id).toBe('silver')
    expect(getNextTier('silver')?.id).toBe('gold')
    expect(getNextTier('gold')?.id).toBe('platinum')
    expect(getNextTier('platinum')).toBeNull()
  })

  it('config exposes sensible defaults', () => {
    const config = getLoyaltyConfig()
    expect(config.pointsPerDollar).toBeGreaterThan(0)
    expect(config.minRedemptionPoints).toBeGreaterThan(0)
    expect(config.pointsExpiryMonths).toBeGreaterThan(0)
    expect(config.signupBonusPoints).toBeGreaterThan(0)
    expect(config.birthdayBonusPoints).toBeGreaterThan(0)
    expect(config.referralBonusPoints).toBeGreaterThan(0)
    expect(config.referralCodeLength).toBeGreaterThanOrEqual(6)
    expect(config.redemptionCodeLength).toBeGreaterThanOrEqual(8)
    expect(config.redemptionExpiryDays).toBeGreaterThan(0)
  })
})
