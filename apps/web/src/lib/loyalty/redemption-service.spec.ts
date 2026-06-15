import { describe, expect, it } from 'vitest'
import {
  canTransitionRedemptionStatus,
  cancelRedemption,
  expireOldRedemptions,
  fulfillRedemption,
  getActiveRedemptionsForAccount,
  getCustomerRedemptions,
  getRedemption,
  getRedemptionByCode,
  redeemReward,
  transitionRedemption,
} from './redemption-service'
import { createLoyaltyStore } from './loyalty-store'
import { createReward } from './reward-service'
import { NotFoundError, RedemptionStateError, ValidationError, RewardUnavailableError } from './loyalty-errors'
import type { LoyaltyAccount, Reward } from './loyalty-types'

const NOW = '2025-01-01T00:00:00Z'

function makeAccount(overrides: Partial<LoyaltyAccount> = {}): LoyaltyAccount {
  return {
    id: 'acc-1',
    customerId: 'cust-1',
    customerEmail: 'cust' + '@' + 'example.com',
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

function seedReward(store: ReturnType<typeof createLoyaltyStore>, overrides: Partial<Reward> = {}): string {
  const input: Parameters<typeof createReward>[1] = {
    code: 'TEST-001',
    slug: 'test-001',
    name: 'Test Reward',
    description: 'For testing',
    type: 'discount_percentage',
    cost: 100,
    value: 10,
    ...overrides,
  }
  return createReward(store, input).id
}

describe('canTransitionRedemptionStatus', () => {
  it('pending can go to fulfilled/cancelled/expired', () => {
    expect(canTransitionRedemptionStatus('pending', 'fulfilled')).toBe(true)
    expect(canTransitionRedemptionStatus('pending', 'cancelled')).toBe(true)
    expect(canTransitionRedemptionStatus('pending', 'expired')).toBe(true)
  })

  it('terminal states cannot transition', () => {
    expect(canTransitionRedemptionStatus('fulfilled', 'cancelled')).toBe(false)
    expect(canTransitionRedemptionStatus('expired', 'pending')).toBe(false)
    expect(canTransitionRedemptionStatus('cancelled', 'pending')).toBe(false)
  })
})

describe('redeemReward', () => {
  it('creates pending redemption, debits points, increments reward count', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 500 })
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    expect(r.status).toBe('pending')
    expect(r.pointsCost).toBe(100)
    expect(r.code).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/)
    expect(store.accounts.get(acc.id)?.pointsBalance).toBe(400)
    expect(store.accounts.get(acc.id)?.pointsRedeemed).toBe(100)
    expect(store.rewards.get(rewardId)?.redeemedCount).toBe(1)
  })

  it('throws NotFoundError for missing account', () => {
    const store = createLoyaltyStore()
    const rewardId = seedReward(store)
    expect(() => redeemReward(store, {
      accountId: 'missing',
      customerId: 'c1',
      customerEmail: 'a' + '@' + 'b.com',
      rewardId,
    }, NOW)).toThrow(NotFoundError)
  })

  it('throws ValidationError for inactive account', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ active: false })
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    expect(() => redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)).toThrow(ValidationError)
  })

  it('throws ValidationError for customer mismatch', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    expect(() => redeemReward(store, {
      accountId: acc.id,
      customerId: 'wrong',
      customerEmail: 'a' + '@' + 'b.com',
      rewardId,
    }, NOW)).toThrow(ValidationError)
  })

  it('throws RewardUnavailableError for insufficient points', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 50 })
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store, { cost: 100 })
    expect(() => redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)).toThrow(RewardUnavailableError)
  })
})

describe('transitionRedemption', () => {
  it('transitions pending to fulfilled with appliedToOrderId', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    const updated = transitionRedemption(store, r.id, { status: 'fulfilled', appliedToOrderId: 'ord-1' }, NOW)
    expect(updated.status).toBe('fulfilled')
    expect(updated.appliedToOrderId).toBe('ord-1')
    expect(updated.fulfilledAt).toBe(NOW)
  })

  it('throws RedemptionStateError for invalid transition', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    const fulfilled = transitionRedemption(store, r.id, { status: 'fulfilled' }, NOW)
    expect(() => transitionRedemption(store, fulfilled.id, { status: 'cancelled' })).toThrow(RedemptionStateError)
  })
})

describe('cancelRedemption / fulfillRedemption', () => {
  it('cancelRedemption sets cancelled status', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    const cancelled = cancelRedemption(store, r.id, 'Changed mind', NOW)
    expect(cancelled.status).toBe('cancelled')
    expect(cancelled.notes).toBe('Changed mind')
    expect(cancelled.cancelledAt).toBe(NOW)
  })

  it('fulfillRedemption sets fulfilled status', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    const fulfilled = fulfillRedemption(store, r.id, 'ord-99', NOW)
    expect(fulfilled.status).toBe('fulfilled')
    expect(fulfilled.appliedToOrderId).toBe('ord-99')
    expect(fulfilled.fulfilledAt).toBe(NOW)
  })
})

describe('redemption lookups', () => {
  it('getRedemption and getRedemptionByCode', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    expect(getRedemption(store, r.id)).toBe(r)
    expect(getRedemptionByCode(store, r.code)).toBe(r)
  })

  it('getActiveRedemptionsForAccount filters out terminal', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r1 = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    const r2 = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    fulfillRedemption(store, r1.id, undefined, NOW)
    expect(getActiveRedemptionsForAccount(store, acc.id).map((r) => r.id)).toEqual([r2.id])
  })

  it('getCustomerRedemptions returns all', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, NOW)
    expect(getCustomerRedemptions(store, acc.customerId)).toHaveLength(1)
  })
})

describe('expireOldRedemptions', () => {
  it('expires pending redemptions past their expiresAt', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    const r1 = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, '2025-01-01T00:00:00Z')
    const r2 = redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, '2025-01-01T00:00:00Z')
    const expired = expireOldRedemptions(store, '2026-12-31T00:00:00Z')
    expect(expired).toHaveLength(2)
    expect(store.redemptions.get(r1.id)?.status).toBe('expired')
    expect(store.redemptions.get(r2.id)?.status).toBe('expired')
  })

  it('does not expire future redemptions', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const rewardId = seedReward(store)
    redeemReward(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      customerEmail: acc.customerEmail,
      rewardId,
    }, '2025-01-01T00:00:00Z')
    const expired = expireOldRedemptions(store, '2025-01-15T00:00:00Z')
    expect(expired).toHaveLength(0)
  })
})
