import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'

vi.mock('@/lib/loyalty/loyalty-route-store', () => {
  const stableStore = {
    accounts: new Map(),
    transactions: new Map(),
    rewards: new Map(),
    redemptions: new Map(),
    transactionSequence: 0,
    redemptionSequence: 0,
    rewardSequence: 0,
    events: [],
  }
  return {
    getLoyaltyRouteStore: () => stableStore,
    setLoyaltyRouteStore: () => undefined,
    resetLoyaltyRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = { ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) }
  return new NextRequest(url, { method: init.method ?? 'GET', ...(body ? { body } : {}), ...(Object.keys(headers).length > 0 ? { headers } : {}) })
}

function clearStore() {
  const store = getLoyaltyRouteStore()
  store.accounts.clear()
  store.transactions.clear()
  store.rewards.clear()
  store.redemptions.clear()
  store.events = []
}

beforeEach(() => {
  clearStore()
})

afterEach(() => {
  clearStore()
})

describe('GET /api/v1/loyalty/transactions', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/transactions'))
    const body = await res.json()
    expect(body.transactions).toEqual([])
  })

  it('filters by accountId', async () => {
    const store = getLoyaltyRouteStore()
    store.transactions.set('t1', { id: 't1', accountId: 'a1', customerId: 'c1', type: 'earn', amount: 100, balanceAfter: 100, source: 'order', description: 'x', createdAt: '2025-01-01T00:00:00Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/transactions?accountId=a1'))
    const body = await res.json()
    expect(body.total).toBe(1)
  })
})

describe('POST /api/v1/loyalty/transactions', () => {
  it('earns points', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/transactions', {
      method: 'POST',
      body: { accountId: 'a1', customerId: 'c1', type: 'earn', amount: 100, source: 'order', description: 'test' },
    }))
    const body = await res.json()
    expect(res.status).toBe(201)
    expect(body.transaction.amount).toBe(100)
  })

  it('adjusts points', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 100, lifetimePoints: 100, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/transactions', {
      method: 'POST',
      body: { accountId: 'a1', customerId: 'c1', type: 'adjust', amount: 50, source: 'admin_adjustment', description: 'goodwill' },
    }))
    const body = await res.json()
    expect(res.status).toBe(201)
    expect(body.account.pointsBalance).toBe(150)
  })

  it('returns 400 for missing accountId', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/transactions', {
      method: 'POST',
      body: { amount: 100, type: 'earn', source: 'order', description: 'x' },
    }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for missing amount', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/transactions', {
      method: 'POST',
      body: { accountId: 'a1', type: 'earn', source: 'order', description: 'x' },
    }))
    expect(res.status).toBe(400)
  })
})
