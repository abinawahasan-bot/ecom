import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH } from './route'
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

describe('GET /api/v1/loyalty/accounts/[id]', () => {
  it('returns account and recent transactions', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 100, lifetimePoints: 100, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/accounts/a1'), { params: { id: 'a1' } })
    const body = await res.json()
    expect(body.account.id).toBe('a1')
    expect(Array.isArray(body.recentTransactions)).toBe(true)
  })

  it('returns 404 for missing account', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/accounts/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/loyalty/accounts/[id]', () => {
  it('updates customer name', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await PATCH(makeRequest('http://localhost/api/v1/loyalty/accounts/a1', {
      method: 'PATCH',
      body: { customerName: 'Jane Doe' },
    }), { params: { id: 'a1' } })
    const body = await res.json()
    expect(body.account.customerName).toBe('Jane Doe')
  })

  it('toggles active flag', async () => {
    const store = getLoyaltyRouteStore()
    store.accounts.set('a1', { id: 'a1', customerId: 'c1', customerEmail: 'a@b.com', tier: 'bronze', pointsBalance: 0, lifetimePoints: 0, pointsRedeemed: 0, pointsExpired: 0, lifetimeSpend: 0, currency: 'USD', joinedAt: '2025-01-01T00:00:00Z', lastActivityAt: '2025-01-01T00:00:00Z', active: true, optedInMarketing: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const res = await PATCH(makeRequest('http://localhost/api/v1/loyalty/accounts/a1', {
      method: 'PATCH',
      body: { active: false },
    }), { params: { id: 'a1' } })
    const body = await res.json()
    expect(body.account.active).toBe(false)
  })

  it('returns 404 for missing account', async () => {
    const res = await PATCH(makeRequest('http://localhost/api/v1/loyalty/accounts/missing', {
      method: 'PATCH',
      body: { active: false },
    }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})
