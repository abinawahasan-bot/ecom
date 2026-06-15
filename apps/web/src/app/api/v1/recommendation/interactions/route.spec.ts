import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'

vi.mock('@/lib/recommendation/recommendation-route-store', () => {
  const store = {
    catalog: new Map(),
    interactions: new Map(),
    preferences: new Map(),
    segments: new Map(),
    recommendationSets: new Map(),
    recommendationItems: new Map(),
    crossSellSuggestions: new Map(),
    upsellSuggestions: new Map(),
    homePageSlots: new Map(),
    events: new Map(),
    catalogSequence: 0,
    interactionSequence: 0,
    preferenceSequence: 0,
    segmentSequence: 0,
    setSequence: 0,
    itemSequence: 0,
    crossSellSequence: 0,
    upsellSequence: 0,
    slotSequence: 0,
    eventSequence: 0,
    auditLog: [],
  }
  return {
    getRecommendationRouteStore: () => store,
    setRecommendationRouteStore: () => undefined,
    resetRecommendationRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore() {
  const store = getRecommendationRouteStore()
  store.interactions.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/interactions', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/interactions'))
    const body = await res.json()
    expect(body.interactions).toEqual([])
  })
  it('filters by customerId', async () => {
    await POST(makeRequest('http://localhost/api/v1/recommendation/interactions', {
      method: 'POST',
      body: { customerId: 'c1', sku: 'A', type: 'view', context: 'homepage' },
    }))
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/interactions?customerId=c1'))
    const body = await res.json()
    expect(body.total).toBe(1)
  })
})

describe('POST /api/v1/recommendation/interactions', () => {
  it('records a single interaction', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/interactions', {
      method: 'POST',
      body: { customerId: 'c1', sku: 'A', type: 'view', context: 'homepage' },
    }))
    expect(res.status).toBe(201)
  })
  it('bulk records multiple', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/interactions', {
      method: 'POST',
      body: [
        { customerId: 'c1', sku: 'A', type: 'view', context: 'homepage' },
        { customerId: 'c1', sku: 'B', type: 'view', context: 'homepage' },
      ],
    }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.total).toBe(2)
  })
  it('rejects missing customerId', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/interactions', {
      method: 'POST',
      body: { customerId: '', sku: 'A', type: 'view', context: 'homepage' },
    }))
    expect(res.status).toBe(400)
  })
})
