import { describe, expect, it } from 'vitest'
import {
  adjustPoints,
  earnPoints,
  expirePoints,
  getAccountBalance,
  getExpiringPoints,
  getLifetimePoints,
  pointsForOrder,
  redeemPoints,
} from './points-service'
import { createLoyaltyStore } from './loyalty-store'
import { NotFoundError, ValidationError, ConflictError } from './loyalty-errors'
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

describe('earnPoints', () => {
  it('credits points and updates lifetime', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 0, lifetimePoints: 0 })
    store.accounts.set(acc.id, acc)
    const { transaction, account, upgradedTier } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 100,
      source: 'order',
      description: 'Test earn',
    })
    expect(transaction.amount).toBe(100)
    expect(transaction.balanceAfter).toBe(100)
    expect(account.pointsBalance).toBe(100)
    expect(account.lifetimePoints).toBe(100)
    expect(upgradedTier).toBeNull()
  })

  it('throws NotFoundError for missing account', () => {
    const store = createLoyaltyStore()
    expect(() => earnPoints(store, {
      accountId: 'missing',
      customerId: 'c1',
      type: 'earn',
      amount: 100,
      source: 'order',
      description: 'x',
    })).toThrow(NotFoundError)
  })

  it('throws ValidationError for non-positive amount', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    expect(() => earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 0,
      source: 'order',
      description: 'x',
    })).toThrow(ValidationError)
  })

  it('throws ConflictError for inactive account', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ active: false })
    store.accounts.set(acc.id, acc)
    expect(() => earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 100,
      source: 'order',
      description: 'x',
    })).toThrow(ConflictError)
  })

  it('triggers tier upgrade when crossing threshold', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ tier: 'bronze', pointsBalance: 400, lifetimePoints: 400 })
    store.accounts.set(acc.id, acc)
    const { account, upgradedTier } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 200,
      source: 'order',
      description: 'Crosses silver',
    })
    expect(upgradedTier).toBe('silver')
    expect(account.tier).toBe('silver')
    expect(account.lastTierUpgradeAt).toBeDefined()
  })

  it('does not change tier when not crossing threshold', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ tier: 'silver', pointsBalance: 800, lifetimePoints: 800 })
    store.accounts.set(acc.id, acc)
    const { account, upgradedTier } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 50,
      source: 'order',
      description: 'Within silver',
    })
    expect(upgradedTier).toBeNull()
    expect(account.tier).toBe('silver')
  })

  it('sets expiresAt on earn transactions', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 0, lifetimePoints: 0 })
    store.accounts.set(acc.id, acc)
    const { transaction } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 50,
      source: 'order',
      description: 'x',
    })
    expect(transaction.expiresAt).toBeDefined()
  })

  it('does not set expiresAt on adjust', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 0, lifetimePoints: 0 })
    store.accounts.set(acc.id, acc)
    const { transaction } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'adjust',
      amount: 50,
      source: 'admin_adjustment',
      description: 'Manual',
    })
    expect(transaction.expiresAt).toBeUndefined()
  })

  it('applies tier bonus on top of amount', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ tier: 'platinum', pointsBalance: 0, lifetimePoints: 0 })
    store.accounts.set(acc.id, acc)
    const { transaction } = earnPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'earn',
      amount: 100,
      source: 'order',
      description: 'Platinum earns 20% bonus',
    })
    expect(transaction.amount).toBe(120)
  })
})

describe('redeemPoints', () => {
  it('debits points and updates pointsRedeemed', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 500, lifetimePoints: 500 })
    store.accounts.set(acc.id, acc)
    const { transaction, account } = redeemPoints(store, {
      accountId: acc.id,
      amount: 100,
      description: 'Test redeem',
    })
    expect(transaction.amount).toBe(-100)
    expect(transaction.type).toBe('redeem')
    expect(account.pointsBalance).toBe(400)
    expect(account.pointsRedeemed).toBe(100)
  })

  it('throws ConflictError for insufficient balance', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 50 })
    store.accounts.set(acc.id, acc)
    expect(() => redeemPoints(store, {
      accountId: acc.id,
      amount: 100,
      description: 'x',
    })).toThrow(ConflictError)
  })

  it('throws ValidationError below min redemption', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 500 })
    store.accounts.set(acc.id, acc)
    expect(() => redeemPoints(store, {
      accountId: acc.id,
      amount: 50,
      description: 'x',
    })).toThrow(ValidationError)
  })
})

describe('adjustPoints', () => {
  it('credits positive adjustment', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 100, lifetimePoints: 100 })
    store.accounts.set(acc.id, acc)
    const { account } = adjustPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'adjust',
      amount: 50,
      source: 'admin_adjustment',
      description: 'Goodwill',
    })
    expect(account.pointsBalance).toBe(150)
    expect(account.lifetimePoints).toBe(150)
  })

  it('handles negative adjustment', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 100, lifetimePoints: 100 })
    store.accounts.set(acc.id, acc)
    const { account } = adjustPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'adjust',
      amount: -50,
      source: 'admin_adjustment',
      description: 'Correction',
    })
    expect(account.pointsBalance).toBe(50)
    expect(account.lifetimePoints).toBe(50)
  })

  it('rejects adjustment resulting in negative balance', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 30 })
    store.accounts.set(acc.id, acc)
    expect(() => adjustPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'adjust',
      amount: -50,
      source: 'admin_adjustment',
      description: 'x',
    })).toThrow(ConflictError)
  })

  it('rejects zero adjustment', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    expect(() => adjustPoints(store, {
      accountId: acc.id,
      customerId: acc.customerId,
      type: 'adjust',
      amount: 0,
      source: 'admin_adjustment',
      description: 'x',
    })).toThrow(ValidationError)
  })
})

describe('expirePoints', () => {
  it('debits balance and tracks expired', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 500, lifetimePoints: 500, pointsExpired: 0 })
    store.accounts.set(acc.id, acc)
    const tx = expirePoints(store, acc, 100, 'Expired 2024-12-01')
    expect(tx).not.toBeNull()
    expect(tx?.amount).toBe(-100)
    expect(tx?.type).toBe('expire')
    expect(store.accounts.get(acc.id)?.pointsBalance).toBe(400)
    expect(store.accounts.get(acc.id)?.pointsExpired).toBe(100)
  })

  it('caps expiry to current balance', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 30 })
    store.accounts.set(acc.id, acc)
    const tx = expirePoints(store, acc, 100, 'Test')
    expect(tx?.amount).toBe(-30)
  })

  it('returns null for zero or negative amount', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    expect(expirePoints(store, acc, 0, 'x')).toBeNull()
    expect(expirePoints(store, acc, -5, 'x')).toBeNull()
  })
})

describe('pointsForOrder', () => {
  it('applies tier multiplier', () => {
    expect(pointsForOrder(10000, 'bronze')).toBe(100)
    expect(pointsForOrder(10000, 'silver')).toBe(125)
    expect(pointsForOrder(10000, 'gold')).toBe(150)
    expect(pointsForOrder(10000, 'platinum')).toBe(200)
  })
})

describe('getExpiringPoints', () => {
  it('returns points expiring within window', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    const now = new Date('2025-01-01T00:00:00Z')
    store.transactions.set('t1', {
      id: 't1', accountId: acc.id, customerId: acc.customerId, type: 'earn', amount: 100, balanceAfter: 100,
      source: 'order', description: 'x', createdAt: '2024-12-01T00:00:00Z',
      expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    })
    store.transactions.set('t2', {
      id: 't2', accountId: acc.id, customerId: acc.customerId, type: 'earn', amount: 200, balanceAfter: 300,
      source: 'order', description: 'y', createdAt: '2024-11-01T00:00:00Z',
      expiresAt: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    })
    const result = getExpiringPoints(store, acc.id, 60, '2025-01-01T00:00:00Z')
    expect(result.totalExpiring).toBe(100)
    expect(result.transactions).toHaveLength(1)
  })
})

describe('balance helpers', () => {
  it('getAccountBalance and getLifetimePoints', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount({ pointsBalance: 250, lifetimePoints: 1500 })
    store.accounts.set(acc.id, acc)
    expect(getAccountBalance(store, acc.id)).toBe(250)
    expect(getLifetimePoints(store, acc.id)).toBe(1500)
  })
})
