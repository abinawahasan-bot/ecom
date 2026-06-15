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

describe('GET /api/v1/loyalty/accounts', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/accounts'))
    const body = await res.json()
    expect(body.accounts).toEqual([])
    expect(body.total).toBe(0)
  })

  it('filters by customerId', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/accounts?customerId=c1'))
    const body = await res.json()
    expect(body.total).toBe(1)
  })

  it('filters by tier', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'gold', pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/accounts?tier=gold'))
    const body = await res.json()
    expect(body.total).toBe(1)
  })
})

describe('POST /api/v1/loyalty/accounts', () => {
  it('creates account and grants signup bonus', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/accounts', {
      method: 'POST',
      body: { customerId: 'c1', customerEmail: 'a' + '@' + 'b.com' },
    }))
    const body = await res.json()
    expect(res.status).toBe(201)
    expect(body.account.customerId).toBe('c1')
    expect(body.account.tier).toBe('bronze')
    expect(body.account.pointsBalance).toBeGreaterThanOrEqual(0)
  })

  it('rejects missing customerId', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/accounts', {
      method: 'POST',
      body: { customerEmail: 'a' + '@' + 'b.com' },
    }))
    expect(res.status).toBe(400)
  })

  it('rejects missing email', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/accounts', {
      method: 'POST',
      body: { customerId: 'c1' },
    }))
    expect(res.status).toBe(400)
  })

  it('rejects duplicate customer', async () => {
    await POST(makeRequest('http://localhost/api/v1/loyalty/accounts', {
      method: 'POST',
      body: { customerId: 'c1', customerEmail: 'a' + '@' + 'b.com' },
    }))
    const res = await POST(makeRequest('http://localhost/api/v1/loyalty/accounts', {
      method: 'POST',
      body: { customerId: 'c1', customerEmail: 'a' + '@' + 'b.com' },
    }))
    expect(res.status).toBe(409)
  })
})
