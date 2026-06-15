import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { createCatalogProduct } from './catalog-service'
import { recordInteraction, upsertPreference } from './customer-profile-service'
import { createCrossSellSuggestion } from './cross-sell-service'
import {
  deleteExpiredSets,
  generateRecommendations,
  getRecommendationSet,
  listAllItems,
  listAllSets,
  listRecommendationSetsForCustomer,
  markItemAdded,
  markItemClicked,
  markItemPurchased,
  markItemShown,
  dismissItem,
} from './recommendation-engine-service'

function seedCatalog(store: ReturnType<typeof createRecommendationStore>) {
  createCatalogProduct(store, { sku: 'TEE-M', productId: 'p1', name: 'Cotton Tee M', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: ['bestseller'], tags: ['summer'], collections: ['core'], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'TEE-L', productId: 'p2', name: 'Cotton Tee L', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: ['bestseller'], tags: ['summer'], collections: ['core'], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'HOODIE', productId: 'p3', name: 'Hoodie', description: 'd', category: 'knitwear', brand: 'MERIDIAN', basePrice: 80, baseCurrency: 'USD', attributes: ['premium'], tags: ['winter'], collections: ['core'], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'JEANS', productId: 'p4', name: 'Jeans', description: 'd', category: 'denim', brand: 'MERIDIAN', basePrice: 100, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
}

describe('generateRecommendations', () => {
  it('returns trending recommendations', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 10; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'view', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending', maxItems: 4 })
    expect(set.strategy).toBe('trending')
    expect(set.items.length).toBeGreaterThan(0)
    expect(set.items[0]?.sku).toBe('TEE-M')
  })

  it('returns best_selling recommendations', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'best_selling', context: 'homepage', placement: 'homepage_trending' })
    expect(set.items[0]?.sku).toBe('TEE-M')
  })

  it('returns new_arrivals based on launchedAt', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const set = generateRecommendations(store, { strategy: 'new_arrivals', context: 'homepage', placement: 'homepage_new_arrivals' })
    expect(set.items.length).toBeGreaterThan(0)
  })

  it('returns content_based recommendations using jaccard similarity', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const set = generateRecommendations(store, { strategy: 'content_based', context: 'product_detail', placement: 'product_detail_related', sourceSku: 'TEE-M' })
    expect(set.items.length).toBeGreaterThan(0)
    expect(set.items.every((i) => i.sku !== 'TEE-M')).toBe(true)
  })

  it('returns collaborative_filtering recommendations for customer with history', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 3; i++) {
      recordInteraction(store, { customerId: 'me', sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    recordInteraction(store, { customerId: 'similar', sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    recordInteraction(store, { customerId: 'similar', sku: 'HOODIE', type: 'purchase', context: 'homepage' })
    const set = generateRecommendations(store, { strategy: 'collaborative_filtering', context: 'homepage', placement: 'homepage_personalized', customerId: 'me' })
    expect(set.items.some((i) => i.sku === 'HOODIE')).toBe(true)
  })

  it('frequently_bought_together returns cross-sell suggestions', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, { rule: 'frequently_bought_together', sourceSku: 'TEE-M', targetSku: 'HOODIE', confidence: 0.8, coOccurrenceCount: 50, totalOrders: 100, conversionRate: 0.5 })
    const set = generateRecommendations(store, { strategy: 'frequently_bought_together', context: 'product_detail', placement: 'product_detail_cross_sell', sourceSku: 'TEE-M' })
    expect(set.items[0]?.sku).toBe('HOODIE')
  })

  it('customers_also_viewed returns view history matches', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 3; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'view', context: 'product_detail' })
      recordInteraction(store, { customerId: `c${i}`, sku: 'HOODIE', type: 'view', context: 'product_detail' })
    }
    const set = generateRecommendations(store, { strategy: 'customers_also_viewed', context: 'product_detail', placement: 'product_detail_related', sourceSku: 'TEE-M' })
    expect(set.items[0]?.sku).toBe('HOODIE')
  })

  it('personalized returns preference-based picks', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    upsertPreference(store, { customerId: 'c1', favoriteCategories: ['tees'] })
    const set = generateRecommendations(store, { strategy: 'personalized', context: 'homepage', placement: 'homepage_personalized', customerId: 'c1' })
    expect(set.items.length).toBeGreaterThan(0)
  })

  it('hybrid combines multiple strategies', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'view', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'hybrid', context: 'homepage', placement: 'homepage_personalized', customerId: 'c1' })
    expect(set.items.length).toBeGreaterThan(0)
  })

  it('rejects invalid maxItems', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending', maxItems: 0 })).toThrow()
    expect(() => generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending', maxItems: 100 })).toThrow()
  })

  it('rejects unknown sourceSku', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => generateRecommendations(store, { strategy: 'frequently_bought_together', context: 'product_detail', placement: 'product_detail_cross_sell', sourceSku: 'X' })).toThrow()
  })

  it('filters by category', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const set = generateRecommendations(store, { strategy: 'best_selling', context: 'homepage', placement: 'homepage_trending', categoryFilter: 'tees' })
    expect(set.items.every((i) => i.sku.startsWith('TEE'))).toBe(true)
  })

  it('filters by brand', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCatalogProduct(store, { sku: 'X', productId: 'pX', name: 'X', description: 'd', category: 'tees', brand: 'OTHER', basePrice: 10, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
    const set = generateRecommendations(store, { strategy: 'best_selling', context: 'homepage', placement: 'homepage_trending', brandFilter: 'OTHER' })
    expect(set.items.every((i) => i.sku === 'X')).toBe(true)
  })
})

describe('getRecommendationSet and list helpers', () => {
  it('getRecommendationSet throws for unknown id', () => {
    expect(() => getRecommendationSet(createRecommendationStore(), 'X')).toThrow()
  })
  it('listAllSets, listAllItems, listRecommendationSetsForCustomer', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending', customerId: 'c1' })
    expect(listAllSets(store)).toHaveLength(1)
    expect(listAllItems(store).length).toBeGreaterThan(0)
    expect(listRecommendationSetsForCustomer(store, 'c1')).toHaveLength(1)
    expect(listRecommendationSetsForCustomer(store, 'x')).toHaveLength(0)
  })
})

describe('markItem*', () => {
  it('markItemShown marks shown', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const item = set.items[0]!
    const m = markItemShown(store, item.id)
    expect(m.shown).toBe(true)
  })
  it('markItemClicked marks clicked', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const item = set.items[0]!
    const m = markItemClicked(store, item.id)
    expect(m.clicked).toBe(true)
  })
  it('markItemAdded marks added', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const item = set.items[0]!
    const m = markItemAdded(store, item.id)
    expect(m.added).toBe(true)
  })
  it('markItemPurchased marks purchased', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const item = set.items[0]!
    const m = markItemPurchased(store, item.id)
    expect(m.purchased).toBe(true)
  })
  it('dismissItem records event but does not mutate', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, { customerId: `c${i}`, sku: 'TEE-M', type: 'purchase', context: 'homepage' })
    }
    const set = generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const item = set.items[0]!
    const m = dismissItem(store, item.id)
    expect(m.shown).toBe(false)
  })
  it('all mark* reject unknown id', () => {
    const store = createRecommendationStore()
    expect(() => markItemShown(store, 'X')).toThrow()
    expect(() => markItemClicked(store, 'X')).toThrow()
    expect(() => markItemAdded(store, 'X')).toThrow()
    expect(() => markItemPurchased(store, 'X')).toThrow()
    expect(() => dismissItem(store, 'X')).toThrow()
  })
})

describe('deleteExpiredSets', () => {
  it('deletes expired sets', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    const deleted = deleteExpiredSets(store, '2099-01-01T00:00:00Z')
    expect(deleted).toBe(1)
    expect(listAllSets(store)).toHaveLength(0)
  })
  it('returns 0 when none expired', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    generateRecommendations(store, { strategy: 'trending', context: 'homepage', placement: 'homepage_trending' })
    expect(deleteExpiredSets(store, '2000-01-01T00:00:00Z')).toBe(0)
  })
})
