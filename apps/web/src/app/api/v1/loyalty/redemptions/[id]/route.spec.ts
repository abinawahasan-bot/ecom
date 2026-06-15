import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH } from './route'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import { createReward } from '@/lib/loyalty/reward-service'
import { redeemReward } from '@/lib/loyalty/redemption-service'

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

function seedPendingRedemption() {
  const store = getLoyaltyRouteStore()
  store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'gold', pointsBalance: 1000, lifetimePoints: 2000, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
  const r = createReward(store, { code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
  return redeemReward(store, { accountId: 'a1', customerId: 'c1', customerEmail: 'a@b.com', rewardId: r.id })
}

describe('GET /api/v1/loyalty/redemptions/[id]', () => {
  it('returns redemption', async () => {
    const r = seedPendingRedemption()
    const res = await GET(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`), { params: { id: r.id } })
    const body = await res.json()
    expect(body.redemption.id).toBe(r.id)
  })

  it('returns 404 for missing', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/redemptions/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/loyalty/redemptions/[id]', () => {
  it('transitions to fulfilled', async () => {
    const r = seedPendingRedemption()
    const res = await PATCH(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`, {
      method: 'PATCH',
      body: { status: 'fulfilled', appliedToOrderId: 'ord-1' },
    }), { params: { id: r.id } })
    const body = await res.json()
    expect(body.redemption.status).toBe('fulfilled')
    expect(body.redemption.appliedToOrderId).toBe('ord-1')
  })

  it('transitions to cancelled', async () => {
    const r = seedPendingRedemption()
    const res = await PATCH(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`, {
      method: 'PATCH',
      body: { status: 'cancelled', reason: 'Customer changed mind' },
    }), { params: { id: r.id } })
    const body = await res.json()
    expect(body.redemption.status).toBe('cancelled')
  })

  it('returns 409 for invalid transition', async () => {
    const r = seedPendingRedemption()
    await PATCH(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`, {
      method: 'PATCH',
      body: { status: 'fulfilled' },
    }), { params: { id: r.id } })
    const res = await PATCH(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    }), { params: { id: r.id } })
    expect(res.status).toBe(409)
  })

  it('returns 400 for missing status', async () => {
    const r = seedPendingRedemption()
    const res = await PATCH(makeRequest(`http://localhost/api/v1/loyalty/redemptions/${r.id}`, {
      method: 'PATCH',
      body: {},
    }), { params: { id: r.id } })
    expect(res.status).toBe(400)
  })
})
