import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE, GET, PATCH } from './route'
import { POST as POST_CATALOG } from '../route'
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

async function seed() {
  await POST_CATALOG(makeRequest('http://localhost/api/v1/recommendation/catalog', {
    method: 'POST',
    body: { sku: 'SKU-1', productId: 'p1', name: 'Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] },
  }))
}

function clearStore() {
  const store = getRecommendationRouteStore()
  store.catalog.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/catalog/[id]', () => {
  it('returns the product', async () => {
    await seed()
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'SKU-1' }) })
    const body = await res.json()
    expect(body.product.sku).toBe('SKU-1')
  })
  it('returns 404 for unknown', async () => {
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/recommendation/catalog/[id]', () => {
  it('updates', async () => {
    await seed()
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'New' } }), { params: Promise.resolve({ id: 'SKU-1' }) })
    const body = await res.json()
    expect(body.product.name).toBe('New')
  })
  it('rejects unknown id', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'X' } }), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/recommendation/catalog/[id]', () => {
  it('discontinues', async () => {
    await seed()
    const res = await DELETE(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'SKU-1' }) })
    const body = await res.json()
    expect(body.product.active).toBe(false)
  })
  it('reactivates with ?reactivate=true', async () => {
    await seed()
    await DELETE(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'SKU-1' }) })
    const res = await DELETE(makeRequest('http://localhost/x?reactivate=true'), { params: Promise.resolve({ id: 'SKU-1' }) })
    const body = await res.json()
    expect(body.product.active).toBe(true)
  })
  it('rejects unknown id', async () => {
    const res = await DELETE(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})
