import { describe, expect, it } from 'vitest'
import { buildProductActions, buildProductSummary, toProductImageView, toProductVariantView, toProductView } from './products-types'
import { buildProduct } from './products-test-fixtures'

describe('products-types and helpers', () => {
  it('toProductImageView formats', () => {
    const v = toProductImageView({ id: 'i1', url: 'https://x', altText: 'A', position: 0, width: 100, height: 200 })
    expect(v.positionLabel).toBe('#1')
    expect(v.formattedDimensions).toBe('100×200')
  })
  it('toProductImageView no dimensions', () => {
    const v = toProductImageView({ id: 'i1', url: 'https://x', altText: 'A', position: 5 })
    expect(v.positionLabel).toBe('#6')
    expect(v.formattedDimensions).toBe('—')
  })
  it('toProductVariantView formats', () => {
    const v = toProductVariantView({ id: 'v1', productId: 'p1', sku: 'X', name: 'S', optionValues: { size: 'S' }, price: 50, inventory: 5, images: [] })
    expect(v.formattedPrice).toBe('$50.00')
    expect(v.formattedInventory).toBe('5')
    expect(v.inStock).toBe(true)
  })
  it('toProductVariantView out of stock', () => {
    const v = toProductVariantView({ id: 'v1', productId: 'p1', sku: 'X', name: 'S', optionValues: {}, price: 50, inventory: 0, images: [] })
    expect(v.inStock).toBe(false)
  })
  it('toProductView aggregates', () => {
    const p = buildProduct({ variants: [], images: [] })
    const v = toProductView(p)
    expect(v.statusLabel).toBe('Active')
    expect(v.formattedPrice).toBe('$180.00')
    expect(v.onSale).toBe(true)
    expect(v.margin).toBe(90)
    expect(v.formattedMargin).toBe('$90.00')
    expect(v.statusTone).toBe('success')
    expect(v.visibilityTone).toBe('success')
  })
  it('toProductView status tones', () => {
    expect(toProductView(buildProduct({ status: 'draft' })).statusTone).toBe('neutral')
    expect(toProductView(buildProduct({ status: 'archived' })).statusTone).toBe('warning')
    expect(toProductView(buildProduct({ status: 'discontinued' })).statusTone).toBe('danger')
    expect(toProductView(buildProduct({ status: 'out_of_stock' })).statusTone).toBe('warning')
  })
  it('toProductView visibility tones', () => {
    expect(toProductView(buildProduct({ visibility: 'hidden' })).visibilityTone).toBe('warning')
    expect(toProductView(buildProduct({ visibility: 'catalog_only' })).visibilityTone).toBe('info')
  })
  it('toProductView low stock / out of stock', () => {
    expect(toProductView(buildProduct({ inventory: { quantity: 0, reserved: 0, available: 0, lowStockThreshold: 5, trackInventory: true, allowBackorder: false } })).outOfStock).toBe(true)
    expect(toProductView(buildProduct({ inventory: { quantity: 3, reserved: 0, available: 3, lowStockThreshold: 5, trackInventory: true, allowBackorder: false } })).lowStock).toBe(true)
  })
  it('toProductView no cost = no margin', () => {
    const p = buildProduct()
    delete (p as { costPrice?: number }).costPrice
    expect(toProductView(p).margin).toBe(0)
  })
  it('buildProductSummary', () => {
    const a = buildProductSummary({ totalProducts: 5, totalVariants: 10, totalInventory: 100, totalValue: 5000, activeCount: 3, draftCount: 1, archivedCount: 1, lowStockCount: 2, outOfStockCount: 0 })
    expect(a.tone).toBe('success')
    expect(a.summary).toContain('5 products')
  })
  it('buildProductSummary warning', () => {
    const a = buildProductSummary({ totalProducts: 5, totalVariants: 10, totalInventory: 100, totalValue: 5000, activeCount: 3, draftCount: 1, archivedCount: 1, lowStockCount: 2, outOfStockCount: 1 })
    expect(a.tone).toBe('warning')
  })
  it('buildProductSummary empty', () => {
    const a = buildProductSummary({ totalProducts: 0, totalVariants: 0, totalInventory: 0, totalValue: 0, activeCount: 0, draftCount: 0, archivedCount: 0, lowStockCount: 0, outOfStockCount: 0 })
    expect(a.tone).toBe('neutral')
  })
  it('buildProductActions per status', () => {
    expect(buildProductActions(toProductView(buildProduct({ status: 'draft' }))).map((a) => a.key)).toEqual(['activate', 'archive'])
    expect(buildProductActions(toProductView(buildProduct({ status: 'active' }))).map((a) => a.key)).toEqual(['archive', 'outOfStock', 'discontinue'])
    expect(buildProductActions(toProductView(buildProduct({ status: 'out_of_stock' }))).map((a) => a.key)).toEqual(['activate', 'discontinue'])
    expect(buildProductActions(toProductView(buildProduct({ status: 'archived' }))).map((a) => a.key)).toEqual(['activate', 'unpublish'])
    expect(buildProductActions(toProductView(buildProduct({ status: 'discontinued' })))).toEqual([])
  })
})
