import { describe, expect, it } from 'vitest'
import {
  appendLoyaltyEvent,
  createLoyaltyStore,
  getAccountByCustomerId,
  getAccountById,
  listAccounts,
  listActiveRewards,
  listAllRewards,
  listAllRedemptions,
  listAllTransactions,
  listRedemptionsByAccount,
  listRedemptionsByCustomer,
  listTransactionsByAccount,
  listTransactionsByCustomer,
  nextRedemptionSequence,
  nextRewardSequence,
  nextTransactionSequence,
} from './loyalty-store'
import type { LoyaltyAccount, PointsTransaction, Reward, RewardRedemption } from './loyalty-types'

const NOW = '2025-01-01T00:00:00Z'

function makeAccount(overrides: Partial<LoyaltyAccount> = {}): LoyaltyAccount {
  return {
    id: 'acc-1',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    customerName: 'Jane Doe',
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

function makeTransaction(overrides: Partial<PointsTransaction> = {}): PointsTransaction {
  return {
    id: 'pxt-1',
    accountId: 'acc-1',
    customerId: 'cust-1',
    type: 'earn',
    amount: 100,
    balanceAfter: 100,
    source: 'order',
    description: 'Test',
    createdAt: NOW,
    ...overrides,
  }
}

function makeReward(overrides: Partial<Reward> = {}): Reward {
  return {
    id: 'rwd-1',
    code: 'TEST-001',
    slug: 'test-001',
    name: 'Test Reward',
    description: 'For testing',
    type: 'discount_percentage',
    cost: 100,
    value: 10,
    stock: null,
    redeemedCount: 0,
    active: true,
    highlight: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeRedemption(overrides: Partial<RewardRedemption> = {}): RewardRedemption {
  return {
    id: 'rdm-1',
    code: 'TEST-12345',
    accountId: 'acc-1',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    rewardId: 'rwd-1',
    rewardCode: 'TEST-001',
    rewardName: 'Test Reward',
    rewardType: 'discount_percentage',
    pointsCost: 100,
    status: 'pending',
    expiresAt: '2025-04-01T00:00:00Z',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('createLoyaltyStore', () => {
  it('creates empty store with sequences', () => {
    const store = createLoyaltyStore()
    expect(store.accounts.size).toBe(0)
    expect(store.transactions.size).toBe(0)
    expect(store.rewards.size).toBe(0)
    expect(store.redemptions.size).toBe(0)
    expect(store.transactionSequence).toBe(0)
    expect(store.redemptionSequence).toBe(0)
    expect(store.rewardSequence).toBe(0)
    expect(store.events).toEqual([])
  })
})

describe('account lookups', () => {
  it('getAccountById and getAccountByCustomerId', () => {
    const store = createLoyaltyStore()
    const acc = makeAccount()
    store.accounts.set(acc.id, acc)
    expect(getAccountById(store, 'acc-1')).toBe(acc)
    expect(getAccountById(store, 'missing')).toBeUndefined()
    expect(getAccountByCustomerId(store, 'cust-1')).toBe(acc)
    expect(getAccountByCustomerId(store, 'cust-99')).toBeUndefined()
  })

  it('listAccounts sorts by lifetimePoints descending', () => {
    const store = createLoyaltyStore()
    store.accounts.set('a1', makeAccount({ id: 'a1', customerId: 'c1', lifetimePoints: 100 }))
    store.accounts.set('a2', makeAccount({ id: 'a2', customerId: 'c2', lifetimePoints: 500 }))
    store.accounts.set('a3', makeAccount({ id: 'a3', customerId: 'c3', lifetimePoints: 200 }))
    const list = listAccounts(store)
    expect(list.map((a) => a.id)).toEqual(['a2', 'a3', 'a1'])
  })
})

describe('transaction listing', () => {
  it('lists by account and customer, sorted desc by createdAt', () => {
    const store = createLoyaltyStore()
    store.transactions.set('t1', makeTransaction({ id: 't1', accountId: 'acc-1', customerId: 'cust-1', createdAt: '2025-01-01T00:00:00Z' }))
    store.transactions.set('t2', makeTransaction({ id: 't2', accountId: 'acc-1', customerId: 'cust-1', createdAt: '2025-01-05T00:00:00Z' }))
    store.transactions.set('t3', makeTransaction({ id: 't3', accountId: 'acc-2', customerId: 'cust-2', createdAt: '2025-01-10T00:00:00Z' }))
    expect(listTransactionsByAccount(store, 'acc-1').map((t) => t.id)).toEqual(['t2', 't1'])
    expect(listTransactionsByCustomer(store, 'cust-1').map((t) => t.id)).toEqual(['t2', 't1'])
    expect(listAllTransactions(store)).toHaveLength(3)
  })
})

describe('reward listing', () => {
  it('listActiveRewards filters inactive', () => {
    const store = createLoyaltyStore()
    store.rewards.set('r1', makeReward({ id: 'r1', cost: 100, active: true }))
    store.rewards.set('r2', makeReward({ id: 'r2', cost: 200, active: false }))
    store.rewards.set('r3', makeReward({ id: 'r3', cost: 50, active: true }))
    expect(listActiveRewards(store).map((r) => r.id)).toEqual(['r3', 'r1'])
  })

  it('listAllRewards includes all, sorted by cost', () => {
    const store = createLoyaltyStore()
    store.rewards.set('r1', makeReward({ id: 'r1', cost: 100 }))
    store.rewards.set('r2', makeReward({ id: 'r2', cost: 200 }))
    expect(listAllRewards(store).map((r) => r.cost)).toEqual([100, 200])
  })
})

describe('redemption listing', () => {
  it('lists by account and customer, sorted desc by createdAt', () => {
    const store = createLoyaltyStore()
    store.redemptions.set('rd1', makeRedemption({ id: 'rd1', accountId: 'acc-1', customerId: 'cust-1', createdAt: '2025-01-01T00:00:00Z' }))
    store.redemptions.set('rd2', makeRedemption({ id: 'rd2', accountId: 'acc-1', customerId: 'cust-1', createdAt: '2025-01-05T00:00:00Z' }))
    expect(listRedemptionsByAccount(store, 'acc-1').map((r) => r.id)).toEqual(['rd2', 'rd1'])
    expect(listRedemptionsByCustomer(store, 'cust-1').map((r) => r.id)).toEqual(['rd2', 'rd1'])
    expect(listAllRedemptions(store)).toHaveLength(2)
  })
})

describe('sequence counters', () => {
  it('nextTransactionSequence increments', () => {
    const store = createLoyaltyStore()
    expect(nextTransactionSequence(store)).toBe(1)
    expect(nextTransactionSequence(store)).toBe(2)
    expect(store.transactionSequence).toBe(2)
  })

  it('nextRedemptionSequence increments', () => {
    const store = createLoyaltyStore()
    expect(nextRedemptionSequence(store)).toBe(1)
    expect(nextRedemptionSequence(store)).toBe(2)
    expect(store.redemptionSequence).toBe(2)
  })

  it('nextRewardSequence increments', () => {
    const store = createLoyaltyStore()
    expect(nextRewardSequence(store)).toBe(1)
    expect(nextRewardSequence(store)).toBe(2)
    expect(store.rewardSequence).toBe(2)
  })
})

describe('appendLoyaltyEvent', () => {
  it('appends event to store', () => {
    const store = createLoyaltyStore()
    appendLoyaltyEvent(store, 'test.event', { foo: 'bar' })
    expect(store.events).toHaveLength(1)
    expect(store.events[0]?.type).toBe('test.event')
    expect(store.events[0]?.payload).toEqual({ foo: 'bar' })
  })
})
