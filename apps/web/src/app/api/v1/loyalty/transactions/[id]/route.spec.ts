import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'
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

function makeRequest(url: string): NextRequest {
  return new NextRequest(url, { method: 'GET' })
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

describe('GET /api/v1/loyalty/transactions/[id]', () => {
  it('returns transaction', async () => {
    const store = getLoyaltyRouteStore()
    store.transactions.set('t1', { id: 't1', accountId: 'a1', customerId: 'c1', type: 'earn', amount: 100, balanceAfter: 100, source: 'order', description: 'x', createdAt: '2025-01-01T00:00:00Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/transactions/t1'), { params: { id: 't1' } })
    const body = await res.json()
    expect(body.transaction.id).toBe('t1')
  })

  it('returns 404 for missing', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/loyalty/transactions/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})
