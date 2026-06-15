import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import {
  createCatalogProduct,
  discontinueCatalogProduct,
  listActiveProductsInCatalog,
  listByBrand,
  listByCategory,
  listRelatedSkus,
  reactivateCatalogProduct,
  searchCatalog,
  updateCatalogProduct,
} from './catalog-service'

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    sku: 'SKU-1',
    productId: 'PROD-1',
    name: 'Cotton Tee',
    description: 'A soft cotton tee',
    category: 'tees' as const,
    brand: 'MERIDIAN',
    basePrice: 29.99,
    baseCurrency: 'USD' as const,
    attributes: ['bestseller' as const, 'organic' as const],
    tags: ['summer', 'casual'],
    collections: ['core'],
    relatedSkus: ['SKU-2'],
    ...overrides,
  }
}

describe('createCatalogProduct', () => {
  it('creates and stores a product', () => {
    const store = createRecommendationStore()
    const p = createCatalogProduct(store, makeInput())
    expect(p.sku).toBe('SKU-1')
    expect(p.active).toBe(true)
    expect(p.attributes).toContain('bestseller')
    expect(p.id).toMatch(/^pc_/)
  })

  it('rejects empty SKU', () => {
    const store = createRecommendationStore()
    expect(() => createCatalogProduct(store, makeInput({ sku: '' }))).toThrow()
  })
  it('rejects empty name', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ name: '' }))).toThrow()
  })
  it('rejects empty productId', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ productId: '' }))).toThrow()
  })
  it('rejects empty brand', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ brand: '' }))).toThrow()
  })
  it('rejects invalid category', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ category: 'unknown' as never }))).toThrow()
  })
  it('rejects invalid currency', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ baseCurrency: 'XYZ' as never }))).toThrow()
  })
  it('rejects negative price', () => {
    expect(() => createCatalogProduct(createRecommendationStore(), makeInput({ basePrice: -1 }))).toThrow()
  })
  it('rejects duplicate SKU', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    expect(() => createCatalogProduct(store, makeInput())).toThrow()
  })
})

describe('updateCatalogProduct', () => {
  it('updates fields', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    const updated = updateCatalogProduct(store, 'SKU-1', { name: 'Cotton Tee Pro', basePrice: 39.99 })
    expect(updated.name).toBe('Cotton Tee Pro')
    expect(updated.basePrice).toBe(39.99)
  })
  it('rejects unknown SKU', () => {
    expect(() => updateCatalogProduct(createRecommendationStore(), 'X', { name: 'X' })).toThrow()
  })
  it('rejects invalid category on update', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    expect(() => updateCatalogProduct(store, 'SKU-1', { category: 'unknown' as never })).toThrow()
  })
  it('rejects negative price on update', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    expect(() => updateCatalogProduct(store, 'SKU-1', { basePrice: -1 })).toThrow()
  })
})

describe('discontinueCatalogProduct and reactivateCatalogProduct', () => {
  it('toggles active', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    const d = discontinueCatalogProduct(store, 'SKU-1')
    expect(d.active).toBe(false)
    const r = reactivateCatalogProduct(store, 'SKU-1')
    expect(r.active).toBe(true)
  })
  it('rejects unknown SKU', () => {
    expect(() => discontinueCatalogProduct(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('listActiveProductsInCatalog and filters', () => {
  it('filters active products', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    createCatalogProduct(store, makeInput({ sku: 'SKU-2', productId: 'PROD-2', category: 'shirts' }))
    expect(listActiveProductsInCatalog(store)).toHaveLength(2)
  })
  it('listByCategory', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    createCatalogProduct(store, makeInput({ sku: 'SKU-2', productId: 'PROD-2', category: 'shirts' }))
    expect(listByCategory(store, 'tees')).toHaveLength(1)
  })
  it('listByBrand', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    createCatalogProduct(store, makeInput({ sku: 'SKU-2', productId: 'PROD-2', brand: 'OTHER' }))
    expect(listByBrand(store, 'MERIDIAN')).toHaveLength(1)
  })
  it('listRelatedSkus returns only active related products', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    createCatalogProduct(store, makeInput({ sku: 'SKU-2', productId: 'PROD-2', relatedSkus: [] }))
    const list = listRelatedSkus(store, 'SKU-1')
    expect(list).toHaveLength(1)
    expect(list[0]?.sku).toBe('SKU-2')
  })
  it('listRelatedSkus returns empty for unknown source', () => {
    expect(listRelatedSkus(createRecommendationStore(), 'X')).toEqual([])
  })
})

describe('searchCatalog', () => {
  it('matches name, brand, sku, tag', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    expect(searchCatalog(store, 'Cotton')).toHaveLength(1)
    expect(searchCatalog(store, 'MERIDIAN')).toHaveLength(1)
    expect(searchCatalog(store, 'SKU-1')).toHaveLength(1)
    expect(searchCatalog(store, 'summer')).toHaveLength(1)
  })
  it('returns all when query is empty', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    expect(searchCatalog(store, '')).toHaveLength(1)
  })
  it('filters by category', () => {
    const store = createRecommendationStore()
    createCatalogProduct(store, makeInput())
    createCatalogProduct(store, makeInput({ sku: 'SKU-2', productId: 'PROD-2', category: 'shirts' }))
    expect(searchCatalog(store, '', 'tees')).toHaveLength(1)
  })
})
