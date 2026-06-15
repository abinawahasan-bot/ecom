import { describe, expect, it } from 'vitest'
import { appendAudit, createProductsStore, getProductById, getProductBySku, getProductBySlug, listAllProducts, listProductsByCategory, listProductsByStatus, listProductsByTag, listProductsByVendor, nextSequence } from './products-store'

function seed(store: ReturnType<typeof createProductsStore>) {
  store.products.set('p1', { id: 'p1', sku: 'SKU-1', name: 'A', slug: 'a', description: '', shortDescription: '', price: 10, currency: 'USD', status: 'active', visibility: 'visible', type: 'physical', categories: ['shoes'], tags: ['sale'], images: [], variants: [], inventory: { quantity: 10, reserved: 0, available: 10, lowStockThreshold: 5, trackInventory: true, allowBackorder: false }, seo: { keywords: [], slug: 'a' }, attributes: {}, relatedProducts: [], vendor: 'Acme', taxable: true, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-02T00:00:00.000Z' })
  store.products.set('p2', { id: 'p2', sku: 'SKU-2', name: 'B', slug: 'b', description: '', shortDescription: '', price: 20, currency: 'USD', status: 'draft', visibility: 'hidden', type: 'digital', categories: ['books'], tags: ['new'], images: [], variants: [], inventory: { quantity: 0, reserved: 0, available: 0, lowStockThreshold: 5, trackInventory: true, allowBackorder: false }, seo: { keywords: [], slug: 'b' }, attributes: {}, relatedProducts: [], vendor: 'Acme', taxable: true, createdAt: '2025-01-03T00:00:00.000Z', updatedAt: '2025-01-04T00:00:00.000Z' })
}

describe('products-store', () => {
  it('createProductsStore empty', () => {
    const s = createProductsStore()
    expect(s.products.size).toBe(0)
    expect(s.sequence).toBe(0)
  })
  it('sequences', () => {
    const s = createProductsStore()
    expect(nextSequence(s)).toBe(1)
    expect(nextSequence(s)).toBe(2)
  })
  it('get / list / filter', () => {
    const s = createProductsStore()
    seed(s)
    expect(getProductById(s, 'p1')?.name).toBe('A')
    expect(getProductById(s, 'nope')).toBeUndefined()
    expect(getProductBySku(s, 'SKU-2')?.id).toBe('p2')
    expect(getProductBySku(s, 'nope')).toBeUndefined()
    expect(getProductBySlug(s, 'b')?.id).toBe('p2')
    expect(getProductBySlug(s, 'nope')).toBeUndefined()
    expect(listAllProducts(s).length).toBe(2)
    expect(listProductsByStatus(s, 'active').length).toBe(1)
    expect(listProductsByCategory(s, 'books').length).toBe(1)
    expect(listProductsByTag(s, 'sale').length).toBe(1)
    expect(listProductsByVendor(s, 'Acme').length).toBe(2)
  })
  it('appendAudit', () => {
    const s = createProductsStore()
    appendAudit(s, 'x', { y: 1 })
    expect(s.auditLog.length).toBe(1)
  })
})
