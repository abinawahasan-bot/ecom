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

describe('GET /api/v1/loyalty/rewards', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/rewards'))
    const body = await res.json()
    expect(body.rewards).toEqual([])
  })
})

describe('POST /api/v1/loyalty/rewards', () => {
  it('creates reward', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/rewards', {
      method: 'POST',
      body: { code: 'TEST-001', slug: 'test-001', name: 'Test', description: 'x', type: 'discount_percentage', cost: 100, value: 10 },
    }))
    const body = await res.json()
    expect(res.status).toBe(201)
    expect(body.reward.code).toBe('TEST-001')
  })

  it('rejects missing name', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/rewards', {
      method: 'POST',
      body: { code: 'X', slug: 'x', name: '', description: 'x', type: 'discount_percentage', cost: 100, value: 10 },
    }))
    expect(res.status).toBe(400)
  })

  it('rejects negative cost', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/rewards', {
      method: 'POST',
      body: { code: 'X', slug: 'x', name: 'X', description: 'x', type: 'discount_percentage', cost: -1, value: 10 },
    }))
    expect(res.status).toBe(400)
  })

  it('rejects duplicate code', async () => {
    const body1 = { code: 'DUP', slug: 'dup1', name: 'X', description: 'x', type: 'discount_percentage' as const, cost: 100, value: 10 }
    await POST(makeRequest('http://localhost/api/v1/loyalty/rewards', { method: 'POST', body: body1 }))
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/rewards', { method: 'POST', body: body1 }))
    expect(res.status).toBe(409)
  })
})
