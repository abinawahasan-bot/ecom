import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DELETE, GET, PATCH } from './route'
import { POST as POST_HS } from '../route'
import { POST as POST_CATALOG } from '../../catalog/route'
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

async function seed(): Promise<string> {
  await POST_CATALOG(makeRequest('http://localhost/x', { method: 'POST', body: { sku: 'A', productId: 'p1', name: 'A', description: 'd', category: 'tees', brand: 'M', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] } }))
  const res = await POST_HS(makeRequest('http://localhost/x', { method: 'POST', body: { name: 'Hero', placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling', maxItems: 6 } }))
  const body = await res.json()
  return body.slot.id as string
}

function clearStore() {
  const store = getRecommendationRouteStore()
  store.homePageSlots.clear()
  store.catalog.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/recommendation/homepage-slots/[id]', () => {
  it('returns slot', async () => {
    const id = await seed()
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ id }) })
    const body = await res.json()
    expect(body.slot.id).toBe(id)
  })
  it('returns 404 for unknown', async () => {
    const res = await GET(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/recommendation/homepage-slots/[id]', () => {
  it('updates name', async () => {
    const id = await seed()
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'New' } }), { params: Promise.resolve({ id }) })
    const body = await res.json()
    expect(body.slot.name).toBe('New')
  })
  it('previews with ?generate=true', async () => {
    const id = await seed()
    const res = await PATCH(makeRequest(`http://localhost/x?generate=true`, { method: 'PATCH' }), { params: Promise.resolve({ id }) })
    const body = await res.json()
    expect(body.result).toBeDefined()
  })
  it('rejects invalid strategy in update', async () => {
    const id = await seed()
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { strategy: 'bogus' as never } }), { params: Promise.resolve({ id }) })
    expect(res.status).toBe(400)
  })
  it('rejects unknown id', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'X' } }), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/recommendation/homepage-slots/[id]', () => {
  it('deactivates', async () => {
    const id = await seed()
    const res = await DELETE(makeRequest('http://localhost/x'), { params: Promise.resolve({ id }) })
    const body = await res.json()
    expect(body.slot.active).toBe(false)
  })
  it('rejects unknown id', async () => {
    const res = await DELETE(makeRequest('http://localhost/x'), { params: Promise.resolve({ id: 'X' }) })
    expect(res.status).toBe(404)
  })
})
