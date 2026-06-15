import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { createCatalogProduct } from './catalog-service'
import { createSegment } from './segment-service'
import { upsertPreference } from './customer-profile-service'
import { createCrossSellSuggestion } from './cross-sell-service'
import { createUpsellSuggestion } from './upsell-service'
import {
  createHomePageSlot,
  deactivateHomePageSlot,
  generatePersonalizedHomePage,
  getHomePageSlot,
  listActiveHomePageSlots,
  listAllHomePageSlots,
  previewHomePageSlot,
  suggestCrossSellForHomePage,
  suggestUpsellForHomePage,
  updateHomePageSlot,
} from './personalization-service'

function seedCatalog(store: ReturnType<typeof createRecommendationStore>) {
  createCatalogProduct(store, { sku: 'A', productId: 'p1', name: 'A', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'B', productId: 'p2', name: 'B', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 40, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'C', productId: 'p3', name: 'C', description: 'd', category: 'shirts', brand: 'MERIDIAN', basePrice: 50, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
}

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Hero',
    description: 'Hero rail',
    placement: 'homepage_hero' as const,
    strategy: 'best_selling' as const,
    maxItems: 5,
    segmentIds: [],
    fallbackStrategy: 'trending' as const,
    priority: 10,
    ...overrides,
  }
}

describe('createHomePageSlot', () => {
  it('creates a slot', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(s.name).toBe('Hero')
    expect(s.active).toBe(true)
  })
  it('rejects empty name', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ name: '' }))).toThrow()
  })
  it('rejects invalid placement', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ placement: 'unknown' as never }))).toThrow()
  })
  it('rejects invalid strategy', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ strategy: 'unknown' as never }))).toThrow()
  })
  it('rejects invalid fallback', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ fallbackStrategy: 'unknown' as never }))).toThrow()
  })
  it('rejects maxItems 0', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ maxItems: 0 }))).toThrow()
  })
  it('rejects maxItems 51', () => {
    expect(() => createHomePageSlot(createRecommendationStore(), makeInput({ maxItems: 51 }))).toThrow()
  })
})

describe('updateHomePageSlot', () => {
  it('updates', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    const u = updateHomePageSlot(store, s.id, { name: 'New' })
    expect(u.name).toBe('New')
  })
  it('rejects unknown id', () => {
    expect(() => updateHomePageSlot(createRecommendationStore(), 'X', { name: 'X' })).toThrow()
  })
  it('rejects invalid placement', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(() => updateHomePageSlot(store, s.id, { placement: 'unknown' as never })).toThrow()
  })
  it('rejects invalid strategy', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(() => updateHomePageSlot(store, s.id, { strategy: 'unknown' as never })).toThrow()
  })
  it('rejects invalid fallback', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(() => updateHomePageSlot(store, s.id, { fallbackStrategy: 'unknown' as never })).toThrow()
  })
  it('rejects maxItems out of range', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(() => updateHomePageSlot(store, s.id, { maxItems: 100 })).toThrow()
  })
})

describe('deactivateHomePageSlot', () => {
  it('deactivates', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    const d = deactivateHomePageSlot(store, s.id)
    expect(d.active).toBe(false)
  })
  it('rejects unknown id', () => {
    expect(() => deactivateHomePageSlot(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('getHomePageSlot, listActiveHomePageSlots, listAllHomePageSlots', () => {
  it('lists', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    expect(getHomePageSlot(store, s.id).name).toBe('Hero')
    expect(listActiveHomePageSlots(store)).toHaveLength(1)
    expect(listAllHomePageSlots(store)).toHaveLength(1)
    deactivateHomePageSlot(store, s.id)
    expect(listActiveHomePageSlots(store)).toHaveLength(0)
    expect(listAllHomePageSlots(store)).toHaveLength(1)
  })
  it('getHomePageSlot throws', () => {
    expect(() => getHomePageSlot(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('generatePersonalizedHomePage', () => {
  it('returns layout with slots', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createHomePageSlot(store, makeInput())
    const layout = generatePersonalizedHomePage(store, undefined, 'sess_1')
    expect(layout.slots).toHaveLength(1)
    expect(layout.personalized).toBe(false)
  })
  it('marks personalized for known customer', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createHomePageSlot(store, makeInput())
    const layout = generatePersonalizedHomePage(store, 'cust_1', undefined)
    expect(layout.personalized).toBe(true)
  })
  it('skips slots outside active time window', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createHomePageSlot(store, makeInput({ startsAt: '2030-01-01T00:00:00Z' }))
    const layout = generatePersonalizedHomePage(store, undefined, undefined)
    expect(layout.slots).toHaveLength(0)
  })
  it('skips slots that ended', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createHomePageSlot(store, makeInput({ endsAt: '2000-01-01T00:00:00Z' }))
    const layout = generatePersonalizedHomePage(store, undefined, undefined)
    expect(layout.slots).toHaveLength(0)
  })
  it('resolves cross-sell slot using cross-sell suggestions', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, { rule: 'frequently_bought_together', sourceSku: 'A', targetSku: 'B', confidence: 0.8, coOccurrenceCount: 50, totalOrders: 100, conversionRate: 0.5 })
    createHomePageSlot(store, makeInput({ placement: 'product_detail_cross_sell', strategy: 'frequently_bought_together' }))
    const layout = generatePersonalizedHomePage(store, undefined, undefined)
    expect(layout.slots[0]?.items[0]?.sku).toBe('B')
  })
  it('resolves upsell slot using upsell suggestions', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, { rule: 'price_tier_upgrade', sourceSku: 'A', targetSku: 'B', priceDelta: 10, priceDeltaCurrency: 'USD', valueProposition: 'Better', additionalValue: 20, conversionRate: 0.2 })
    createHomePageSlot(store, makeInput({ placement: 'product_detail_upsell', strategy: 'hybrid' }))
    const layout = generatePersonalizedHomePage(store, undefined, undefined)
    expect(layout.slots[0]?.items[0]?.sku).toBe('B')
  })
  it('uses fallback strategy when segment does not match', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const seg = createSegment(store, { code: 'SEG-A', name: 'A', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 99999 }] })
    createHomePageSlot(store, makeInput({ segmentIds: [seg.id], strategy: 'best_selling', fallbackStrategy: 'new_arrivals' }))
    upsertPreference(store, { customerId: 'cust' })
    const layout = generatePersonalizedHomePage(store, 'cust', undefined)
    expect(layout.slots[0]?.resolvedStrategy).toBe('new_arrivals')
    expect(layout.slots[0]?.reason).toContain('Fallback')
  })
  it('uses direct strategy when customer matches', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const seg = createSegment(store, { code: 'SEG-A', name: 'A', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 0 }] })
    createHomePageSlot(store, makeInput({ segmentIds: [seg.id] }))
    upsertPreference(store, { customerId: 'cust' })
    const layout = generatePersonalizedHomePage(store, 'cust', undefined)
    expect(layout.slots[0]?.resolvedStrategy).toBe('best_selling')
  })
})

describe('previewHomePageSlot', () => {
  it('previews slot', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createHomePageSlot(store, makeInput())
    const r = previewHomePageSlot(store, s.id, undefined)
    expect(r.slot.id).toBe(s.id)
  })
  it('throws for inactive slot', () => {
    const store = createRecommendationStore()
    const s = createHomePageSlot(store, makeInput())
    deactivateHomePageSlot(store, s.id)
    expect(() => previewHomePageSlot(store, s.id, undefined)).toThrow()
  })
  it('throws for unknown slot', () => {
    expect(() => previewHomePageSlot(createRecommendationStore(), 'X', undefined)).toThrow()
  })
})

describe('suggestCrossSellForHomePage and suggestUpsellForHomePage', () => {
  it('cross-sell returns items', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, { rule: 'frequently_bought_together', sourceSku: 'A', targetSku: 'B', confidence: 0.5, coOccurrenceCount: 10, totalOrders: 100, conversionRate: 0.1 })
    const r = suggestCrossSellForHomePage(store, 'A')
    expect(r.items[0]?.sku).toBe('B')
  })
  it('upsell returns items', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, { rule: 'price_tier_upgrade', sourceSku: 'A', targetSku: 'B', priceDelta: 10, priceDeltaCurrency: 'USD', valueProposition: 'Better', additionalValue: 20, conversionRate: 0.2 })
    const r = suggestUpsellForHomePage(store, 'A')
    expect(r.items[0]?.sku).toBe('B')
  })
  it('cross-sell returns empty when none', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const r = suggestCrossSellForHomePage(store, 'A')
    expect(r.items).toEqual([])
  })
  it('upsell returns empty when none', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const r = suggestUpsellForHomePage(store, 'A')
    expect(r.items).toEqual([])
  })
})
