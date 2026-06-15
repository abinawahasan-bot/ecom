import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH } from './route'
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
  store.preferences.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/preferences/[customerId]', () => {
  it('returns 404 for unknown', async () => {
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ customerId: 'unknown' }) })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/recommendation/preferences/[customerId]', () => {
  it('creates preferences', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { favoriteCategories: ['tees'] } }), { params: Promise.resolve({ customerId: 'C1' }) })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.preferences.customerId).toBe('C1')
    expect(body.preferences.favoriteCategories).toEqual(['tees'])
  })
  it('updates existing preferences', async () => {
    await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { favoriteCategories: ['tees'] } }), { params: Promise.resolve({ customerId: 'C1' }) })
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { favoriteCategories: ['pants'] } }), { params: Promise.resolve({ customerId: 'C1' }) })
    const body = await res.json()
    expect(body.preferences.favoriteCategories).toEqual(['pants'])
  })
  it('rejects empty customerId', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { favoriteCategories: [] } }), { params: Promise.resolve({ customerId: '' }) })
    expect(res.status).toBe(400)
  })
  it('GET returns upserted preferences', async () => {
    await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { favoriteCategories: ['tees'] } }), { params: Promise.resolve({ customerId: 'C1' }) })
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ customerId: 'C1' }) })
    const body = await res.json()
    expect(body.preferences.customerId).toBe('C1')
  })
})
