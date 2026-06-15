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
  store.catalog.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/catalog', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/recommendation/catalog'))
    const body = await res.json()
    expect(body.products).toEqual([])
  })
})

describe('POST /api/v1/recommendation/catalog', () => {
  it('creates a product', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/catalog', {
      method: 'POST',
      body: { sku: 'SKU-1', productId: 'p1', name: 'Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] },
    }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.product.sku).toBe('SKU-1')
  })
  it('rejects missing sku', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/catalog', {
      method: 'POST',
      body: { sku: '', productId: 'p1', name: 'Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] },
    }))
    expect(res.status).toBe(400)
  })
  it('rejects duplicate sku', async () => {
    const payload = { sku: 'DUP', productId: 'p1', name: 'Tee', description: 'd', category: 'tees' as const, brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD' as const, attributes: [], tags: [], collections: [], relatedSkus: [] }
    await POST(makeRequest('http://localhost/api/v1/recommendation/catalog', { method: 'POST', body: payload }))
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/catalog', { method: 'POST', body: payload }))
    expect(res.status).toBe(409)
  })
})
