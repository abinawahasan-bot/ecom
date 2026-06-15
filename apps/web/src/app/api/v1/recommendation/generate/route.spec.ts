import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { POST as POST_CATALOG } from '../catalog/route'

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
  store.recommendationSets.clear()
  store.recommendationItems.clear()
  store.catalog.clear()
  store.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('POST /api/v1/recommendation/generate', () => {
  it('generates a trending set', async () => {
    await seedCatalog()
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/generate', {
      method: 'POST',
      body: { strategy: 'trending', context: 'homepage', placement: 'homepage_hero' },
    }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.set.strategy).toBe('trending')
  })
  it('rejects unknown source', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/generate', {
      method: 'POST',
      body: { strategy: 'content_based', context: 'product_detail', placement: 'product_detail_similar', sourceSku: 'X' },
    }))
    expect(res.status).toBe(422)
  })
  it('returns empty set on empty catalog', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/recommendation/generate', {
      method: 'POST',
      body: { strategy: 'trending', context: 'homepage', placement: 'homepage_hero' },
    }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.set.items).toEqual([])
  })
})
