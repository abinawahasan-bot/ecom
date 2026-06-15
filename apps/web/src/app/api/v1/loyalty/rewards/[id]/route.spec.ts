import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE, GET, PATCH } from './route'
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

describe('GET /api/v1/loyalty/rewards/[id]', () => {
  it('returns reward', async () => {
    const store = getLoyaltyRouteStore()
    const r = createReward(store, { code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
    const res = await GET(makeRequest(`http://localhost/api/v1/loyalty/rewards/${r.id}`), { params: { id: r.id } })
    const body = await res.json()
    expect(body.reward.id).toBe(r.id)
  })

  it('returns 404 for missing', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/rewards/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/loyalty/rewards/[id]', () => {
  it('updates fields', async () => {
    const store = getLoyaltyRouteStore()
    const r = createReward(store, { code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
    const res = await PATCH(makeRequest(`http://localhost/api/v1/loyalty/rewards/${r.id}`, {
      method: 'PATCH',
      body: { name: 'Updated', cost: 200 },
    }), { params: { id: r.id } })
    const body = await res.json()
    expect(body.reward.name).toBe('Updated')
    expect(body.reward.cost).toBe(200)
  })
})

describe('DELETE /api/v1/loyalty/rewards/[id]', () => {
  it('archives reward', async () => {
    const store = getLoyaltyRouteStore()
    const r = createReward(store, { code: 'TEST', slug: 'test', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 })
    const res = await DELETE(makeRequest(`http://localhost/api/v1/loyalty/rewards/${r.id}`), { params: { id: r.id } })
    const body = await res.json()
    expect(body.reward.active).toBe(false)
  })

  it('returns 404 for missing', async () => {
    const res = await DELETE(makeRequest('http://localhost/api/v1/loyalty/rewards/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})
