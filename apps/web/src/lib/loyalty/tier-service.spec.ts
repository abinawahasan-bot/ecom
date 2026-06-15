import { describe, expect, it } from 'vitest'
import {
  canAccessReward,
  evaluateTier,
  getAccountPerks,
  getAllTiers,
  getNextTierForAccount,
  isHighestTier,
  pointsToNextTier,
  progressPercentToNextTier,
  reevaluateAccountTier,
  shouldUpgradeTier,
} from './tier-service'
import { getLoyaltyRouteStore, resetLoyaltyRouteStore, setLoyaltyRouteStore } from './loyalty-route-store'
import { createLoyaltyStore } from './loyalty-store'
import type { LoyaltyAccount } from './loyalty-types'

const NOW = '2025-01-01T00:00:00Z'

function makeAccount(overrides: Partial<LoyaltyAccount> = {}): LoyaltyAccount {
  return {
    id: 'acc-1',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    tier: 'bronze',
    pointsBalance: 100,
    lifetimePoints: 100,
    pointsRedeemed: 0,
    pointsExpired: 0,
    lifetimeSpend: 0,
    currency: 'USD',
    joinedAt: NOW,
    lastActivityAt: NOW,
    active: true,
    optedInMarketing: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('evaluateTier', () => {
  it('returns bronze for 0-499 points', () => {
    expect(evaluateTier(0).id).toBe('bronze')
    expect(evaluateTier(499).id).toBe('bronze')
  })

  it('returns silver for 500-1999 points', () => {
    expect(evaluateTier(500).id).toBe('silver')
    expect(evaluateTier(1999).id).toBe('silver')
  })

  it('returns gold for 2000-4999 points', () => {
    expect(evaluateTier(2000).id).toBe('gold')
    expect(evaluateTier(4999).id).toBe('gold')
  })

  it('returns platinum for 5000+ points', () => {
    expect(evaluateTier(5000).id).toBe('platinum')
    expect(evaluateTier(100000).id).toBe('platinum')
  })
})

describe('reevaluateAccountTier', () => {
  it('returns tier based on lifetimePoints', () => {
    const acc = makeAccount({ lifetimePoints: 1500 })
    expect(reevaluateAccountTier(acc).id).toBe('silver')
  })
})

describe('getNextTierForAccount', () => {
  it('returns next tier for non-platinum', () => {
    expect(getNextTierForAccount(makeAccount({ tier: 'bronze' }))?.id).toBe('silver')
    expect(getNextTierForAccount(makeAccount({ tier: 'silver' }))?.id).toBe('gold')
    expect(getNextTierForAccount(makeAccount({ tier: 'gold' }))?.id).toBe('platinum')
  })

  it('returns null for platinum', () => {
    expect(getNextTierForAccount(makeAccount({ tier: 'platinum' }))).toBeNull()
  })
})

describe('pointsToNextTier', () => {
  it('returns remaining points', () => {
    expect(pointsToNextTier(makeAccount({ tier: 'bronze', lifetimePoints: 0 }))).toBe(500)
    expect(pointsToNextTier(makeAccount({ tier: 'silver', lifetimePoints: 1000 }))).toBe(1000)
  })

  it('returns 0 at top tier', () => {
    expect(pointsToNextTier(makeAccount({ tier: 'platinum' }))).toBe(0)
  })
})

describe('progressPercentToNextTier', () => {
  it('returns 0-100 progress', () => {
    expect(progressPercentToNextTier(makeAccount({ tier: 'bronze', lifetimePoints: 0 }))).toBe(0)
    expect(progressPercentToNextTier(makeAccount({ tier: 'bronze', lifetimePoints: 250 }))).toBe(50)
    expect(progressPercentToNextTier(makeAccount({ tier: 'bronze', lifetimePoints: 500 }))).toBe(100)
  })

  it('returns 100 at top tier', () => {
    expect(progressPercentToNextTier(makeAccount({ tier: 'platinum' }))).toBe(100)
  })
})

describe('shouldUpgradeTier', () => {
  it('returns true when crossing threshold', () => {
    const acc = makeAccount({ tier: 'bronze', lifetimePoints: 100 })
    expect(shouldUpgradeTier(acc, 500)).toBe(true)
    expect(shouldUpgradeTier(acc, 2000)).toBe(true)
    expect(shouldUpgradeTier(acc, 5000)).toBe(true)
  })

  it('returns false within current tier', () => {
    const acc = makeAccount({ tier: 'silver', lifetimePoints: 1000 })
    expect(shouldUpgradeTier(acc, 1500)).toBe(false)
  })
})

describe('canAccessReward', () => {
  it('returns true when no minTier required', () => {
    expect(canAccessReward(makeAccount({ tier: 'bronze' }), undefined)).toBe(true)
  })

  it('returns true when current >= required', () => {
    expect(canAccessReward(makeAccount({ tier: 'gold' }), 'silver')).toBe(true)
  })

  it('returns false when current < required', () => {
    expect(canAccessReward(makeAccount({ tier: 'bronze' }), 'gold')).toBe(false)
  })
})

describe('getAccountPerks', () => {
  it('returns tier definition', () => {
    const acc = makeAccount({ tier: 'platinum' })
    const perks = getAccountPerks(acc)
    expect(perks.id).toBe('platinum')
    expect(perks.concierge).toBe(true)
  })
})

describe('getAllTiers', () => {
  it('returns all 4 tiers', () => {
    expect(getAllTiers()).toHaveLength(4)
  })
})

describe('isHighestTier', () => {
  it('only platinum is highest', () => {
    expect(isHighestTier('bronze')).toBe(false)
    expect(isHighestTier('silver')).toBe(false)
    expect(isHighestTier('gold')).toBe(false)
    expect(isHighestTier('platinum')).toBe(true)
  })
})

describe('loyalty-route-store singleton', () => {
  it('returns same store on repeated calls', () => {
    resetLoyaltyRouteStore()
    const a = getLoyaltyRouteStore()
    const b = getLoyaltyRouteStore()
    expect(a).toBe(b)
  })

  it('setLoyaltyRouteStore swaps the store', () => {
    const custom = createLoyaltyStore()
    setLoyaltyRouteStore(custom)
    expect(getLoyaltyRouteStore()).toBe(custom)
    resetLoyaltyRouteStore()
  })

  it('resetLoyaltyRouteStore clears the store', () => {
    const a = getLoyaltyRouteStore()
    resetLoyaltyRouteStore()
    const b = getLoyaltyRouteStore()
    expect(a).not.toBe(b)
  })
})
