import { describe, expect, it } from 'vitest'
import {
  eventFromAccountCreated,
  eventFromRedemption,
  eventFromRewardCreated,
  eventFromTierUpgrade,
  eventFromTransaction,
} from './loyalty-events'
import type { LoyaltyAccount, PointsTransaction, Reward, RewardRedemption } from './loyalty-types'

const NOW = '2025-01-01T00:00:00Z'

describe('eventFromAccountCreated', () => {
  it('emits loyalty.account_created', () => {
    const acc: LoyaltyAccount = {
      id: 'a1', customerId: 'c1', customerEmail: '[email protected]', tier: 'bronze',
      pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0,
      currency: 'USD', joinedAt: NOW, lastActivityAt: NOW, active: true, optedInMarketing: true,
      createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromAccountCreated(acc)
    expect(evt.type).toBe('loyalty.account_created')
    if (evt.type === 'loyalty.account_created') {
      expect(evt.payload.accountId).toBe('a1')
      expect(evt.payload.customerId).toBe('c1')
      expect(evt.payload.tier).toBe('bronze')
    }
  })
})

describe('eventFromTransaction', () => {
  it('earn -> points_earned', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'earn', amount: 100, balanceAfter: 100,
      source: 'order', description: 'x', createdAt: NOW,
    }
    const evt = eventFromTransaction(t)
    expect(evt.type).toBe('loyalty.points_earned')
  })

  it('bonus -> points_earned', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'bonus', amount: 50, balanceAfter: 50,
      source: 'birthday', description: 'x', createdAt: NOW,
    }
    expect(eventFromTransaction(t).type).toBe('loyalty.points_earned')
  })

  it('redeem -> points_redeemed', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'redeem', amount: -100, balanceAfter: 0,
      source: 'redemption', description: 'x', createdAt: NOW, redeemedRewardId: 'rwd-1',
    }
    const evt = eventFromTransaction(t)
    expect(evt.type).toBe('loyalty.points_redeemed')
    if (evt.type === 'loyalty.points_redeemed') {
      expect(evt.payload.amount).toBe(100)
      expect(evt.payload.redemptionId).toBe('rwd-1')
    }
  })

  it('adjust -> points_adjusted', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'adjust', amount: 50, balanceAfter: 50,
      source: 'admin_adjustment', description: 'Goodwill', createdAt: NOW,
    }
    const evt = eventFromTransaction(t)
    expect(evt.type).toBe('loyalty.points_adjusted')
    if (evt.type === 'loyalty.points_adjusted') {
      expect(evt.payload.reason).toBe('Goodwill')
    }
  })

  it('expire -> points_expired', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'expire', amount: -50, balanceAfter: 0,
      source: 'expiry', description: 'x', createdAt: NOW,
    }
    const evt = eventFromTransaction(t)
    expect(evt.type).toBe('loyalty.points_expired')
    if (evt.type === 'loyalty.points_expired') {
      expect(evt.payload.amount).toBe(50)
    }
  })

  it('refund -> points_adjusted fallback', () => {
    const t: PointsTransaction = {
      id: 't1', accountId: 'a1', customerId: 'c1', type: 'refund', amount: 50, balanceAfter: 50,
      source: 'refund', description: 'x', createdAt: NOW,
    }
    const evt = eventFromTransaction(t)
    expect(evt.type).toBe('loyalty.points_adjusted')
  })
})

describe('eventFromTierUpgrade', () => {
  it('emits loyalty.tier_upgraded', () => {
    const acc: LoyaltyAccount = {
      id: 'a1', customerId: 'c1', customerEmail: '[email protected]', tier: 'silver',
      pointsBalance: 500, lifetimePoints: 500, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0,
      currency: 'USD', joinedAt: NOW, lastActivityAt: NOW, active: true, optedInMarketing: true,
      createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromTierUpgrade(acc, 'bronze', 'silver')
    expect(evt.type).toBe('loyalty.tier_upgraded')
    if (evt.type === 'loyalty.tier_upgraded') {
      expect(evt.payload.fromTier).toBe('bronze')
      expect(evt.payload.toTier).toBe('silver')
    }
  })
})

describe('eventFromRewardCreated', () => {
  it('emits loyalty.reward_created', () => {
    const r: Reward = {
      id: 'r1', code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage',
      cost: 100, value: 10, stock: null, redeemedCount: 0, active: true, highlight: false,
      createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromRewardCreated(r)
    expect(evt.type).toBe('loyalty.reward_created')
    if (evt.type === 'loyalty.reward_created') {
      expect(evt.payload.code).toBe('TEST')
      expect(evt.payload.cost).toBe(100)
    }
  })
})

describe('eventFromRedemption', () => {
  it('pending -> redemption_created', () => {
    const r: RewardRedemption = {
      id: 'rd1', code: 'ABC-12345', accountId: 'a1', customerId: 'c1', customerEmail: '[email protected]',
      rewardId: 'r1', rewardCode: 'TEST', rewardName: 'Test', rewardType: 'discount_percentage',
      pointsCost: 100, status: 'pending', expiresAt: '2025-04-01T00:00:00Z', createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromRedemption(r)
    expect(evt.type).toBe('loyalty.redemption_created')
  })

  it('fulfilled -> redemption_fulfilled with orderId', () => {
    const r: RewardRedemption = {
      id: 'rd1', code: 'ABC-12345', accountId: 'a1', customerId: 'c1', customerEmail: '[email protected]',
      rewardId: 'r1', rewardCode: 'TEST', rewardName: 'Test', rewardType: 'discount_percentage',
      pointsCost: 100, status: 'fulfilled', expiresAt: '2025-04-01T00:00:00Z',
      appliedToOrderId: 'ord-1', createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromRedemption(r)
    expect(evt.type).toBe('loyalty.redemption_fulfilled')
    if (evt.type === 'loyalty.redemption_fulfilled') {
      expect(evt.payload.appliedToOrderId).toBe('ord-1')
    }
  })

  it('cancelled -> redemption_cancelled with reason', () => {
    const r: RewardRedemption = {
      id: 'rd1', code: 'ABC-12345', accountId: 'a1', customerId: 'c1', customerEmail: '[email protected]',
      rewardId: 'r1', rewardCode: 'TEST', rewardName: 'Test', rewardType: 'discount_percentage',
      pointsCost: 100, status: 'cancelled', expiresAt: '2025-04-01T00:00:00Z',
      notes: 'Customer changed mind', createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromRedemption(r)
    expect(evt.type).toBe('loyalty.redemption_cancelled')
    if (evt.type === 'loyalty.redemption_cancelled') {
      expect(evt.payload.reason).toBe('Customer changed mind')
    }
  })

  it('expired -> redemption_expired', () => {
    const r: RewardRedemption = {
      id: 'rd1', code: 'ABC-12345', accountId: 'a1', customerId: 'c1', customerEmail: '[email protected]',
      rewardId: 'r1', rewardCode: 'TEST', rewardName: 'Test', rewardType: 'discount_percentage',
      pointsCost: 100, status: 'expired', expiresAt: '2025-04-01T00:00:00Z', createdAt: NOW, updatedAt: NOW,
    }
    const evt = eventFromRedemption(r)
    expect(evt.type).toBe('loyalty.redemption_expired')
  })
})
