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
  store.segments.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/segments', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/segments'))
    const body = await res.json()
    expect(body.segments).toEqual([])
  })
})

describe('POST /api/v1/recommendation/segments', () => {
  it('creates a segment', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/segments', {
      method: 'POST',
      body: { code: 'SEG-1', name: 'VIP', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 1000 }] },
    }))
    expect(res.status).toBe(201)
  })
  it('rejects empty criteria', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/segments', {
      method: 'POST',
      body: { code: 'X', name: 'X', description: 'd', criteria: [] },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects duplicate code', async () => {
    await POST(makeRequest('http://localhost/api/v1/recommendation/segments', {
      method: 'POST',
      body: { code: 'DUP', name: 'VIP', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 1000 }] },
    }))
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/segments', {
      method: 'POST',
      body: { code: 'DUP', name: 'X', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 1 }] },
    }))
    expect(res.status).toBe(409)
  })
})
