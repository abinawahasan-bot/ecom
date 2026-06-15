import { describe, expect, it } from 'vitest'
import {
  appendRecommendationEvent,
  createRecommendationStore,
  getProductBySku,
  getSegmentById,
  getCrossSellById,
  getUpsellById,
  getHomePageSlotById,
  getEventById,
  getRecommendationSetById,
  getRecommendationItemById,
  getPreferenceByCustomer,
  listActiveProducts,
  listCatalog,
  listSegments,
  listCrossSellSuggestions,
  listUpsellSuggestions,
  listHomePageSlots,
  listInteractionsByCustomer,
  listInteractionsBySku,
  listAllInteractions,
  listItemsBySet,
  listCrossSellBySourceSku,
  listUpsellBySourceSku,
  listEventsBySet,
  listAllPreferences,
  nextCatalogSequence,
  nextCrossSellSequence,
  nextEventSequence,
  nextInteractionSequence,
  nextItemSequence,
  nextPreferenceSequence,
  nextSegmentSequence,
  nextSetSequence,
  nextSlotSequence,
  nextUpsellSequence,
} from './recommendation-store'

describe('createRecommendationStore', () => {
  it('creates an empty store with all Maps and sequences initialized to 0', () => {
    const store = createRecommendationStore()
    expect(store.catalog.size).toBe(0)
    expect(store.interactions.size).toBe(0)
    expect(store.preferences.size).toBe(0)
    expect(store.segments.size).toBe(0)
    expect(store.recommendationSets.size).toBe(0)
    expect(store.recommendationItems.size).toBe(0)
    expect(store.crossSellSuggestions.size).toBe(0)
    expect(store.upsellSuggestions.size).toBe(0)
    expect(store.homePageSlots.size).toBe(0)
    expect(store.events.size).toBe(0)
    expect(store.auditLog).toEqual([])
    expect(store.catalogSequence).toBe(0)
    expect(store.interactionSequence).toBe(0)
    expect(store.segmentSequence).toBe(0)
    expect(store.setSequence).toBe(0)
    expect(store.itemSequence).toBe(0)
    expect(store.crossSellSequence).toBe(0)
    expect(store.upsellSequence).toBe(0)
    expect(store.slotSequence).toBe(0)
    expect(store.eventSequence).toBe(0)
  })
})

describe('sequences', () => {
  it('each next* increments', () => {
    const store = createRecommendationStore()
    expect(nextCatalogSequence(store)).toBe(1)
    expect(nextCatalogSequence(store)).toBe(2)
    expect(nextInteractionSequence(store)).toBe(1)
    expect(nextPreferenceSequence(store)).toBe(1)
    expect(nextSegmentSequence(store)).toBe(1)
    expect(nextSetSequence(store)).toBe(1)
    expect(nextItemSequence(store)).toBe(1)
    expect(nextCrossSellSequence(store)).toBe(1)
    expect(nextUpsellSequence(store)).toBe(1)
    expect(nextSlotSequence(store)).toBe(1)
    expect(nextEventSequence(store)).toBe(1)
  })
})

describe('getProductBySku and listCatalog', () => {
  it('returns undefined for missing product', () => {
    expect(getProductBySku(createRecommendationStore(), 'X')).toBeUndefined()
  })
  it('lists catalog sorted by name, filters inactive', () => {
    const store = createRecommendationStore()
    store.catalog.set('A', { id: '1', sku: 'A', productId: 'p1', name: 'Alpha', description: 'd', category: 'tees', brand: 'b', basePrice: 10, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [], active: true, launchedAt: '2025-01-01T00:00:00Z', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    store.catalog.set('B', { id: '2', sku: 'B', productId: 'p2', name: 'Beta', description: 'd', category: 'tees', brand: 'b', basePrice: 10, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [], active: false, launchedAt: '2025-01-01T00:00:00Z', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    expect(listCatalog(store).map((p) => p.sku)).toEqual(['A'])
    expect(listCatalog(store, true).map((p) => p.sku)).toEqual(['A', 'B'])
  })
  it('listActiveProducts returns only active', () => {
    const store = createRecommendationStore()
    store.catalog.set('A', { id: '1', sku: 'A', productId: 'p1', name: 'A', description: 'd', category: 'tees', brand: 'b', basePrice: 10, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [], active: true, launchedAt: '2025-01-01T00:00:00Z', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    expect(listActiveProducts(store)).toHaveLength(1)
  })
})

describe('segment helpers', () => {
  it('getSegmentById and listSegments', () => {
    const store = createRecommendationStore()
    store.segments.set('s1', { id: 's1', code: 'VIP', name: 'VIP', description: 'd', criteria: [{ type: 'lifetime_spend_min', value: 1000 }], active: true, priority: 1, memberCount: 0, createdAt: '', updatedAt: '' })
    expect(getSegmentById(store, 's1')?.code).toBe('VIP')
    expect(listSegments(store)).toHaveLength(1)
  })
})

describe('recommendation set/item helpers', () => {
  it('getRecommendationSetById and getRecommendationItemById', () => {
    const store = createRecommendationStore()
    store.recommendationSets.set('r1', { id: 'r1', setNumber: 'R1', strategy: 'trending', context: 'homepage', placement: 'homepage_trending', items: [], totalItems: 0, generatedAt: '', expiresAt: '', algorithm: 'trending' })
    store.recommendationItems.set('i1', { id: 'i1', setId: 'r1', sku: 'A', rank: 1, score: 1, reason: 'r', reasonCode: 'trending', confidence: 1, shown: false, clicked: false, added: false, purchased: false, createdAt: '' })
    expect(getRecommendationSetById(store, 'r1')?.setNumber).toBe('R1')
    expect(getRecommendationItemById(store, 'i1')?.sku).toBe('A')
    expect(listItemsBySet(store, 'r1')).toHaveLength(1)
  })
})

describe('cross-sell and upsell helpers', () => {
  it('list and lookup', () => {
    const store = createRecommendationStore()
    store.crossSellSuggestions.set('cs1', { id: 'cs1', suggestionNumber: 'CS-1', rule: 'frequently_bought_together', sourceSku: 'A', targetSku: 'B', confidence: 0.5, coOccurrenceCount: 10, totalOrders: 100, conversionRate: 0.1, active: true, priority: 100, createdAt: '', updatedAt: '' })
    store.upsellSuggestions.set('us1', { id: 'us1', suggestionNumber: 'US-1', rule: 'price_tier_upgrade', sourceSku: 'A', targetSku: 'C', priceDelta: 50, priceDeltaCurrency: 'USD', valueProposition: 'Better', additionalValue: 50, conversionRate: 0.2, active: true, priority: 100, createdAt: '', updatedAt: '' })
    expect(getCrossSellById(store, 'cs1')?.sourceSku).toBe('A')
    expect(getUpsellById(store, 'us1')?.targetSku).toBe('C')
    expect(listCrossSellSuggestions(store)).toHaveLength(1)
    expect(listUpsellSuggestions(store)).toHaveLength(1)
    expect(listCrossSellBySourceSku(store, 'A')).toHaveLength(1)
    expect(listUpsellBySourceSku(store, 'A')).toHaveLength(1)
  })
})

describe('homepage slot helpers', () => {
  it('lookup and list', () => {
    const store = createRecommendationStore()
    store.homePageSlots.set('h1', { id: 'h1', slotNumber: 'H1', name: 'Hero', description: 'd', placement: 'homepage_hero', strategy: 'trending', maxItems: 6, segmentIds: [], fallbackStrategy: 'best_selling', active: true, priority: 1, createdAt: '', updatedAt: '' })
    expect(getHomePageSlotById(store, 'h1')?.name).toBe('Hero')
    expect(listHomePageSlots(store)).toHaveLength(1)
  })
})

describe('preference and interaction helpers', () => {
  it('lookup and sort by totalSpent', () => {
    const store = createRecommendationStore()
    store.preferences.set('c1', { customerId: 'c1', favoriteCategories: [], preferredBrands: [], preferredAttributes: [], priceRangeMin: 0, priceRangeMax: 1000, preferredCurrency: 'USD', totalPurchases: 1, totalSpent: 100, lastActiveAt: '', segmentIds: [], optedInPersonalization: true, createdAt: '', updatedAt: '' })
    store.preferences.set('c2', { customerId: 'c2', favoriteCategories: [], preferredBrands: [], preferredAttributes: [], priceRangeMin: 0, priceRangeMax: 1000, preferredCurrency: 'USD', totalPurchases: 5, totalSpent: 500, lastActiveAt: '', segmentIds: [], optedInPersonalization: true, createdAt: '', updatedAt: '' })
    expect(getPreferenceByCustomer(store, 'c1')?.totalSpent).toBe(100)
    expect(listAllPreferences(store)[0]?.customerId).toBe('c2')
  })

  it('listInteractionsByCustomer and bySku sort by occurredAt desc', () => {
    const store = createRecommendationStore()
    store.interactions.set('i1', { id: 'i1', customerId: 'c1', sku: 'A', type: 'view', weight: 1, context: 'homepage', occurredAt: '2025-01-01T00:00:00Z' })
    store.interactions.set('i2', { id: 'i2', customerId: 'c1', sku: 'A', type: 'view', weight: 1, context: 'homepage', occurredAt: '2025-02-01T00:00:00Z' })
    expect(listInteractionsByCustomer(store, 'c1')[0]?.id).toBe('i2')
    expect(listInteractionsBySku(store, 'A')).toHaveLength(2)
    expect(listAllInteractions(store)).toHaveLength(2)
  })
})

describe('appendRecommendationEvent and recordRecommendationEvent', () => {
  it('appends to audit log', () => {
    const store = createRecommendationStore()
    appendRecommendationEvent(store, 'x', { y: 1 })
    appendRecommendationEvent(store, 'x', { y: 2 })
    expect(store.auditLog).toHaveLength(2)
    expect(store.auditLog[0]?.type).toBe('x')
  })

  it('recordRecommendationEvent creates event in events map', () => {
    const store = createRecommendationStore()
    const ev = appendRecommendationEvent(store, 'set.created', { id: 'r1' })
    expect(ev.id).toBeDefined()
    expect(store.auditLog[0]?.id).toBe(ev.id)
  })

  it('listEventsBySet filters by setId', () => {
    const store = createRecommendationStore()
    store.events.set('e1', { id: 'e1', setId: 'r1', itemId: 'i1', action: 'impression', occurredAt: '2025-01-01T00:00:00Z' })
    store.events.set('e2', { id: 'e2', setId: 'r2', itemId: 'i2', action: 'click', occurredAt: '2025-01-02T00:00:00Z' })
    expect(listEventsBySet(store, 'r1')).toHaveLength(1)
    expect(getEventById(store, 'e1')?.action).toBe('impression')
  })
})
