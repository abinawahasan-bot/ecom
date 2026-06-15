import { describe, expect, it } from 'vitest'
import {
  archiveReward,
  assertCanRedeem,
  canAffordReward,
  createReward,
  getAvailableRewardsForAccount,
  getLockedRewardsForAccount,
  getReward,
  getRewardByCode,
  incrementRedemptionCount,
  isRewardAvailable,
  listCatalog,
  updateReward,
} from './reward-service'
import { createLoyaltyStore } from './loyalty-store'
import { DuplicateError, NotFoundError, RewardUnavailableError, ValidationError } from './loyalty-errors'
import type { LoyaltyAccount, Reward } from './loyalty-types'

const NOW = '2025-01-01T00:00:00Z'

function makeAccount(overrides: Partial<LoyaltyAccount> = {}): LoyaltyAccount {
  return {
    id: 'acc-1',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    tier: 'gold',
    pointsBalance: 1000,
    lifetimePoints: 2000,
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

function makeRewardInput(overrides: Partial<Reward> = {}) {
  return {
    code: 'TEST-001',
    slug: 'test-001',
    name: 'Test Reward',
    description: 'For testing',
    type: 'discount_percentage' as const,
    cost: 100,
    value: 10,
    ...overrides,
  }
}

describe('createReward', () => {
  it('creates a reward', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput())
    expect(r.id).toMatch(/^rwd_/)
    expect(r.code).toBe('TEST-001')
    expect(r.active).toBe(true)
    expect(r.redeemedCount).toBe(0)
  })

  it('rejects empty name', () => {
    const store = createLoyaltyStore()
    expect(() => createReward(store, makeRewardInput({ name: '' }))).toThrow(ValidationError)
  })

  it('rejects negative cost', () => {
    const store = createLoyaltyStore()
    expect(() => createReward(store, makeRewardInput({ cost: -1 }))).toThrow(ValidationError)
  })

  it('rejects duplicate code', () => {
    const store = createLoyaltyStore()
    createReward(store, makeRewardInput())
    expect(() => createReward(store, makeRewardInput())).toThrow(DuplicateError)
  })

  it('rejects duplicate slug', () => {
    const store = createLoyaltyStore()
    createReward(store, makeRewardInput())
    expect(() => createReward(store, makeRewardInput({ code: 'OTHER' }))).toThrow(DuplicateError)
  })
})

describe('updateReward', () => {
  it('updates fields', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput())
    const updated = updateReward(store, r.id, { name: 'New Name', cost: 200, active: false })
    expect(updated.name).toBe('New Name')
    expect(updated.cost).toBe(200)
    expect(updated.active).toBe(false)
  })

  it('throws NotFoundError for missing id', () => {
    const store = createLoyaltyStore()
    expect(() => updateReward(store, 'missing', { name: 'x' })).toThrow(NotFoundError)
  })
})

describe('archiveReward', () => {
  it('sets active to false', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput())
    const archived = archiveReward(store, r.id)
    expect(archived.active).toBe(false)
  })
})

describe('reward lookups', () => {
  it('getReward and getRewardByCode', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput())
    expect(getReward(store, r.id)).toBe(r)
    expect(getRewardByCode(store, 'TEST-001')).toBe(r)
  })
})

describe('listCatalog', () => {
  it('returns active rewards by default', () => {
    const store = createLoyaltyStore()
    createReward(store, makeRewardInput({ code: 'A', slug: 'a', cost: 100 }))
    const r2 = createReward(store, makeRewardInput({ code: 'B', slug: 'b', cost: 200 }))
    archiveReward(store, r2.id)
    expect(listCatalog(store)).toHaveLength(1)
    expect(listCatalog(store, true)).toHaveLength(2)
  })
})

describe('isRewardAvailable', () => {
  it('returns true for active reward', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
    }
    const acc = makeAccount()
    expect(isRewardAvailable(r, acc, NOW)).toEqual({ available: true })
  })

  it('returns false for inactive reward', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: false, highlight: false, createdAt: NOW, updatedAt: NOW,
    }
    expect(isRewardAvailable(r, makeAccount(), NOW)).toEqual({ available: false, reason: 'Reward is no longer available' })
  })

  it('returns false when out of stock', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: 0, redeemedCount: 10, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
    }
    expect(isRewardAvailable(r, makeAccount(), NOW)).toEqual({ available: false, reason: 'Reward is out of stock' })
  })

  it('returns false when not yet valid', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
      validFrom: '2026-01-01T00:00:00Z',
    }
    expect(isRewardAvailable(r, makeAccount(), NOW).available).toBe(false)
  })

  it('returns false when expired', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
      validUntil: '2024-01-01T00:00:00Z',
    }
    expect(isRewardAvailable(r, makeAccount(), NOW).available).toBe(false)
  })

  it('returns false when tier too low', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
      minTier: 'platinum',
    }
    expect(isRewardAvailable(r, makeAccount({ tier: 'bronze' }), NOW).available).toBe(false)
  })
})

describe('getAvailableRewardsForAccount / getLockedRewardsForAccount', () => {
  it('splits rewards by tier availability', () => {
    const store = createLoyaltyStore()
    const a: Parameters<typeof createReward>[1] = { code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10 }
    createReward(store, a)
    createReward(store, makeRewardInput({ code: 'B', slug: 'b', minTier: 'gold' }))
    createReward(store, makeRewardInput({ code: 'C', slug: 'c', minTier: 'platinum' }))
    const acc = makeAccount({ tier: 'gold' })
    const available = getAvailableRewardsForAccount(store, acc, NOW)
    const locked = getLockedRewardsForAccount(store, acc)
    expect(available.map((r) => r.code)).toEqual(['A', 'B'])
    expect(locked.map((r) => r.code)).toEqual(['C'])
  })
})

describe('canAffordReward / assertCanRedeem', () => {
  it('canAffordReward checks balance', () => {
    const r: Reward = {
      id: 'r1', code: 'A', slug: 'a', name: 'A', description: 'x', type: 'discount_percentage', cost: 100, value: 10,
      stock: null, redeemedCount: 0, active: true, highlight: false, createdAt: NOW, updatedAt: NOW,
    }
    expect(canAffordReward(makeAccount({ pointsBalance: 200 }), r)).toBe(true)
    expect(canAffordReward(makeAccount({ pointsBalance: 50 }), r)).toBe(false)
  })

  it('assertCanRedeem throws for unavailable', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput())
    const acc = makeAccount({ pointsBalance: 50 })
    expect(() => assertCanRedeem(store, acc, r, NOW)).toThrow(RewardUnavailableError)
  })
})

describe('incrementRedemptionCount', () => {
  it('increments count and decrements stock', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput({ stock: 5 }))
    incrementRedemptionCount(store, r.id)
    const updated = getReward(store, r.id)
    expect(updated.redeemedCount).toBe(1)
    expect(updated.stock).toBe(4)
  })

  it('handles null stock', () => {
    const store = createLoyaltyStore()
    const r = createReward(store, makeRewardInput({ stock: null }))
    incrementRedemptionCount(store, r.id)
    expect(getReward(store, r.id).redeemedCount).toBe(1)
  })
})
