import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import { createReward } from '@/lib/loyalty/reward-service'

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

function seedAccountAndReward() {
  const store = getLoyaltyRouteStore()
  store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'gold', pointsBalance: 1000, lifetimePoints: 2000, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
  const r = createReward(store, { code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
  return r.id
}

describe('GET /api/v1/loyalty/redemptions', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/redemptions'))
    const body = await res.json()
    expect(body.redemptions).toEqual([])
  })
})

describe('POST /api/v1/loyalty/redemptions', () => {
  it('creates pending redemption', async () => {
    const rewardId = seedAccountAndReward()
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/redemptions', {
      method: 'POST',
      body: { accountId: 'a1', customerId: 'c1', customerEmail: 'a@b.com', rewardId },
    }))
    const body = await res.json()
    expect(res.status).toBe(201)
    expect(body.redemption.status).toBe('pending')
    expect(body.redemption.pointsCost).toBe(100)
  })

  it('returns 400 for missing accountId', async () => {
    const rewardId = seedAccountAndReward()
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/redemptions', {
      method: 'POST',
      body: { customerId: 'c1', customerEmail: 'a@b.com', rewardId },
    }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for missing rewardId', async () => {
    seedAccountAndReward()
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/redemptions', {
      method: 'POST',
      body: { accountId: 'a1', customerId: 'c1', customerEmail: 'a@b.com' },
    }))
    expect(res.status).toBe(400)
  })

  it('returns 422 for insufficient points', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 50, lifetimePoints: 50, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const r = createReward(store, { code: 'EXP', slug: 'exp', name: 'Exp', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/redemptions', {
      method: 'POST',
      body: { accountId: 'a1', customerId: 'c1', customerEmail: 'a@b.com', rewardId: r.id },
    }))
    expect(res.status).toBe(422)
  })
})
