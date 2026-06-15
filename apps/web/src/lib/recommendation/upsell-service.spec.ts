import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { createCatalogProduct } from './catalog-service'
import {
  createUpsellSuggestion,
  deactivateUpsell,
  findCheapestUpsell,
  findFreeShippingUpsell,
  getUpsell,
  listActiveUpsell,
  listAllUpsell,
  suggestUpsellForSku,
  updateUpsellSuggestion,
} from './upsell-service'

function seedCatalog(store: ReturnType<typeof createRecommendationStore>) {
  createCatalogProduct(store, { sku: 'SKU-A', productId: 'p1', name: 'Basic Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'SKU-PREMIUM', productId: 'p2', name: 'Premium Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 60, baseCurrency: 'USD', attributes: ['premium'], tags: [], collections: [], relatedSkus: [] })
}

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    rule: 'price_tier_upgrade' as const,
    sourceSku: 'SKU-A',
    targetSku: 'SKU-PREMIUM',
    priceDelta: 30,
    priceDeltaCurrency: 'USD' as const,
    valueProposition: 'Upgrade to premium cotton',
    additionalValue: 50,
    conversionRate: 0.15,
    priority: 10,
    ...overrides,
  }
}

describe('createUpsellSuggestion', () => {
  it('creates an upsell', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const u = createUpsellSuggestion(store, makeInput())
    expect(u.sourceSku).toBe('SKU-A')
    expect(u.targetSku).toBe('SKU-PREMIUM')
    expect(u.active).toBe(true)
  })
  it('rejects invalid rule', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ rule: 'unknown' as never }))).toThrow()
  })
  it('rejects empty sourceSku', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ sourceSku: '' }))).toThrow()
  })
  it('rejects empty targetSku', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ targetSku: '' }))).toThrow()
  })
  it('rejects same source and target', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ targetSku: 'SKU-A' }))).toThrow()
  })
  it('rejects unknown source product', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ sourceSku: 'X' }))).toThrow()
  })
  it('rejects unknown target product', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ targetSku: 'X' }))).toThrow()
  })
  it('rejects priceDelta below min', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ priceDelta: 0 }))).toThrow()
  })
  it('rejects priceDelta above max', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ priceDelta: 10000 }))).toThrow()
  })
  it('rejects empty valueProposition', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createUpsellSuggestion(store, makeInput({ valueProposition: '' }))).toThrow()
  })
  it('rejects duplicate', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, makeInput())
    expect(() => createUpsellSuggestion(store, makeInput())).toThrow()
  })
})

describe('updateUpsellSuggestion', () => {
  it('updates fields', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const u = createUpsellSuggestion(store, makeInput())
    const updated = updateUpsellSuggestion(store, u.id, { valueProposition: 'Better fit', priceDelta: 40 })
    expect(updated.valueProposition).toBe('Better fit')
    expect(updated.priceDelta).toBe(40)
  })
  it('rejects unknown id', () => {
    expect(() => updateUpsellSuggestion(createRecommendationStore(), 'X', { valueProposition: 'X' })).toThrow()
  })
  it('rejects invalid priceDelta', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const u = createUpsellSuggestion(store, makeInput())
    expect(() => updateUpsellSuggestion(store, u.id, { priceDelta: 99999 })).toThrow()
  })
})

describe('deactivateUpsell', () => {
  it('deactivates', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const u = createUpsellSuggestion(store, makeInput())
    const d = deactivateUpsell(store, u.id)
    expect(d.active).toBe(false)
  })
  it('rejects unknown id', () => {
    expect(() => deactivateUpsell(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('getUpsell and lists', () => {
  it('get and list', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const u = createUpsellSuggestion(store, makeInput())
    expect(getUpsell(store, u.id).sourceSku).toBe('SKU-A')
    expect(listActiveUpsell(store)).toHaveLength(1)
    expect(listAllUpsell(store)).toHaveLength(1)
    deactivateUpsell(store, u.id)
    expect(listActiveUpsell(store)).toHaveLength(0)
  })
  it('getUpsell throws', () => {
    expect(() => getUpsell(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('suggestUpsellForSku', () => {
  it('returns up to limit active suggestions', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCatalogProduct(store, { sku: 'SKU-LARGE', productId: 'p3', name: 'Large Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 35, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
    createUpsellSuggestion(store, makeInput())
    createUpsellSuggestion(store, makeInput({ rule: 'larger_size', targetSku: 'SKU-LARGE', priceDelta: 5 }))
    const list = suggestUpsellForSku(store, 'SKU-A', 5)
    expect(list).toHaveLength(2)
  })
  it('returns empty for unknown source', () => {
    expect(suggestUpsellForSku(createRecommendationStore(), 'X', 5)).toEqual([])
  })
})

describe('findCheapestUpsell', () => {
  it('returns the cheapest active upsell', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCatalogProduct(store, { sku: 'SKU-LARGE', productId: 'p3', name: 'Large Tee', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 35, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
    createUpsellSuggestion(store, makeInput({ priceDelta: 30 }))
    createUpsellSuggestion(store, makeInput({ rule: 'larger_size', targetSku: 'SKU-LARGE', priceDelta: 5 }))
    const cheapest = findCheapestUpsell(store, 'SKU-A')
    expect(cheapest?.priceDelta).toBe(5)
  })
  it('returns null when none', () => {
    expect(findCheapestUpsell(createRecommendationStore(), 'SKU-A')).toBeNull()
  })
})

describe('findFreeShippingUpsell', () => {
  it('returns suggestion when gap is met', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, makeInput({ rule: 'free_shipping_threshold', priceDelta: 20 }))
    const result = findFreeShippingUpsell(store, 'SKU-A', 80, 100)
    expect(result).not.toBeNull()
  })
  it('returns null when total meets threshold', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, makeInput({ rule: 'free_shipping_threshold', priceDelta: 20 }))
    expect(findFreeShippingUpsell(store, 'SKU-A', 200, 100)).toBeNull()
  })
  it('returns null when source price below gap', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createUpsellSuggestion(store, makeInput({ rule: 'free_shipping_threshold', priceDelta: 20 }))
    expect(findFreeShippingUpsell(store, 'SKU-A', 10, 100)).toBeNull()
  })
  it('returns null for unknown source', () => {
    expect(findFreeShippingUpsell(createRecommendationStore(), 'X', 80, 100)).toBeNull()
  })
})
