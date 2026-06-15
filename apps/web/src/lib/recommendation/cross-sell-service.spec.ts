import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { createCatalogProduct } from './catalog-service'
import {
  createCrossSellSuggestion,
  deactivateCrossSell,
  getCrossSell,
  incrementCrossSellStats,
  listActiveCrossSell,
  listAllCrossSell,
  suggestCrossSellForSku,
  updateCrossSellSuggestion,
} from './cross-sell-service'

function seedCatalog(store: ReturnType<typeof createRecommendationStore>) {
  createCatalogProduct(store, { sku: 'SKU-A', productId: 'p1', name: 'A', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 30, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'SKU-B', productId: 'p2', name: 'B', description: 'd', category: 'tees', brand: 'MERIDIAN', basePrice: 40, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
  createCatalogProduct(store, { sku: 'SKU-C', productId: 'p3', name: 'C', description: 'd', category: 'shirts', brand: 'OTHER', basePrice: 50, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [] })
}

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    rule: 'frequently_bought_together' as const,
    sourceSku: 'SKU-A',
    targetSku: 'SKU-B',
    confidence: 0.6,
    coOccurrenceCount: 50,
    totalOrders: 100,
    conversionRate: 0.2,
    priority: 10,
    ...overrides,
  }
}

describe('createCrossSellSuggestion', () => {
  it('creates a suggestion', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createCrossSellSuggestion(store, makeInput())
    expect(s.sourceSku).toBe('SKU-A')
    expect(s.targetSku).toBe('SKU-B')
    expect(s.active).toBe(true)
  })
  it('rejects invalid rule', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ rule: 'unknown' as never }))).toThrow()
  })
  it('rejects missing source sku', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ sourceSku: '' }))).toThrow()
  })
  it('rejects missing target sku', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ targetSku: '' }))).toThrow()
  })
  it('rejects same source and target', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ targetSku: 'SKU-A' }))).toThrow()
  })
  it('rejects unknown source product', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ sourceSku: 'SKU-X' }))).toThrow()
  })
  it('rejects invalid confidence', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(() => createCrossSellSuggestion(store, makeInput({ confidence: 1.5 }))).toThrow()
  })
  it('rejects duplicate suggestion', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, makeInput())
    expect(() => createCrossSellSuggestion(store, makeInput())).toThrow()
  })
})

describe('updateCrossSellSuggestion', () => {
  it('updates fields', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createCrossSellSuggestion(store, makeInput())
    const u = updateCrossSellSuggestion(store, s.id, { confidence: 0.9, active: false })
    expect(u.confidence).toBe(0.9)
    expect(u.active).toBe(false)
  })
  it('rejects unknown id', () => {
    expect(() => updateCrossSellSuggestion(createRecommendationStore(), 'X', { confidence: 0.5 })).toThrow()
  })
  it('rejects invalid confidence', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createCrossSellSuggestion(store, makeInput())
    expect(() => updateCrossSellSuggestion(store, s.id, { confidence: -1 })).toThrow()
  })
})

describe('deactivateCrossSell', () => {
  it('deactivates', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createCrossSellSuggestion(store, makeInput())
    const d = deactivateCrossSell(store, s.id)
    expect(d.active).toBe(false)
  })
  it('rejects unknown id', () => {
    expect(() => deactivateCrossSell(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('getCrossSell and lists', () => {
  it('getCrossSell and list filters', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    const s = createCrossSellSuggestion(store, makeInput())
    expect(getCrossSell(store, s.id).sourceSku).toBe('SKU-A')
    expect(listActiveCrossSell(store)).toHaveLength(1)
    expect(listAllCrossSell(store)).toHaveLength(1)
    deactivateCrossSell(store, s.id)
    expect(listActiveCrossSell(store)).toHaveLength(0)
    expect(listAllCrossSell(store)).toHaveLength(1)
  })
  it('getCrossSell throws unknown', () => {
    expect(() => getCrossSell(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('suggestCrossSellForSku', () => {
  it('returns direct suggestions first', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, makeInput({ confidence: 0.9 }))
    createCrossSellSuggestion(store, makeInput({ sourceSku: 'SKU-B', targetSku: 'SKU-A', confidence: 0.3 }))
    const list = suggestCrossSellForSku(store, 'SKU-A', 5)
    expect(list[0]?.confidence).toBe(0.9)
  })
  it('falls back to same-category suggestions', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, makeInput({ sourceSku: 'SKU-B', targetSku: 'SKU-A' }))
    const list = suggestCrossSellForSku(store, 'SKU-A', 5)
    expect(list.some((s) => s.targetSku === 'SKU-A')).toBe(true)
  })
  it('returns empty for unknown source', () => {
    expect(suggestCrossSellForSku(createRecommendationStore(), 'X', 5)).toEqual([])
  })
  it('skips suggestions below confidence threshold', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, makeInput({ confidence: 0.05 }))
    expect(suggestCrossSellForSku(store, 'SKU-A', 5)).toEqual([])
  })
})

describe('incrementCrossSellStats', () => {
  it('increments totalOrders and recalculates conversionRate', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    createCrossSellSuggestion(store, makeInput({ confidence: 0.6, totalOrders: 100, conversionRate: 0.2 }))
    const updated = incrementCrossSellStats(store, 'SKU-A', 'SKU-B', true)
    expect(updated).not.toBeNull()
    expect(updated?.totalOrders).toBe(101)
    expect(updated?.coOccurrenceCount).toBe(51)
  })
  it('returns null for missing source-target pair', () => {
    const store = createRecommendationStore()
    seedCatalog(store)
    expect(incrementCrossSellStats(store, 'SKU-A', 'SKU-C', true)).toBeNull()
  })
})
