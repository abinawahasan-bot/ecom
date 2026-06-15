import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { POST as POST_CATALOG } from '../catalog/route'
import { POST as POST_SEG } from '../segments/route'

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

async function seedCatalog() {
  await POST_CATALOG(makeRequest('http://localhost/x', { method: 'POST', body: { sku: 'A', productId: 'p1', name: 'A', description: 'd', category: 'tees', brand: 'M', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] } }))
}

function clearStore() {
  const store = getRecommendationRouteStore()
  store.homePageSlots.clear()
  store.catalog.clear()
  store.segments.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/homepage-slots', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/homepage-slots'))
    const body = await res.json()
    expect(body.slots).toEqual([])
  })
  it('returns preview layout', async () => {
    await seedCatalog()
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/homepage-slots?preview=true&sessionId=s1'))
    const body = await res.json()
    expect(body.layout).toBeDefined()
    expect(body.layout.sessionId).toBe('s1')
  })
})

describe('POST /api/v1/recommendation/homepage-slots', () => {
  it('creates a slot', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'Hero', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 6 },
    }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.slot.slotNumber).toMatch(/^HPS-/)
  })
  it('rejects invalid placement', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'X', placement: 'nope', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 6 },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects invalid strategy', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'X', placement: 'homepage_hero', strategy: 'bogus', fallbackStrategy: 'best_selling', maxItems: 6 },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects empty name', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: '', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 6 },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects maxItems < 1', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'X', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 0 },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects maxItems > 50', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'X', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 100 },
    }))
    expect(res.status).toBe(400)
  })
  it('accepts segmentIds', async () => {
    await POST_SEG(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'C1', name: 'C1', description: 'd', criteria: [{ type: 'price_range', minPrice: 0, maxPrice: 100 }] } }))
    const store = getRecommendationRouteStore()
    const segId = Array.from(store.segments.values())[0]?.id ?? ''
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/homepage-slots', {
      method: 'POST',
      body: { name: 'X', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 6, segmentIds: [segId] },
    }))
    expect(res.status).toBe(201)
  })
})
