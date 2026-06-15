import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useProductsStore } from './products-store'
import { buildProductStoreSample, productsSampleSeed } from './products-sample-data'
import { buildProduct, buildProductSeed } from './products-test-fixtures'
import { toProductView } from './products-types'
import { ProductKpiCard, ProductKpiGrid, buildKpisFromView } from './ProductsKpiCard'
import { ProductDetailPanel, ProductImagesPanel, ProductListPanel, ProductSeoPanel, ProductSummaryPanel, ProductVariantsPanel } from './ProductsPanels'
import { ProductsTabBar } from './ProductsTabBar'
import { ProductsPage } from './ProductsPage'
import { ToneBadge } from './ToneBadge'

beforeEach(() => { _resetForTests(); useProductsStore.getState().reset() })
afterEach(() => { useProductsStore.getState().reset() })

describe('products components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('ProductKpiCard renders', () => {
    const p = toProductView(productsSampleSeed[0]!)
    render(<ProductKpiCard kpi={{ key: 'price', label: 'Price', value: p.formattedPrice, tone: p.statusTone }} testId="kc" />)
    expect(screen.getByTestId('kc').getAttribute('data-key')).toBe('price')
    expect(screen.getByTestId('kc-value').textContent).toBe('$180.00')
  })

  it('ProductKpiGrid empty + populated', () => {
    const { rerender } = render(<ProductKpiGrid kpis={[]} />)
    expect(screen.getByTestId('empty-kpis')).toBeTruthy()
    const p = toProductView(productsSampleSeed[0]!)
    rerender(<ProductKpiGrid kpis={buildKpisFromView(p)} />)
    expect(screen.getByTestId('products-kpi-grid')).toBeTruthy()
  })

  it('ProductListPanel empty + populated with selection', () => {
    const { rerender } = render(<ProductListPanel products={[]} onSelect={() => undefined} selectedId={null} />)
    expect(screen.getByTestId('empty-products')).toBeTruthy()
    const views = productsSampleSeed.map(toProductView)
    rerender(<ProductListPanel products={views} onSelect={() => undefined} selectedId={views[0]!.id} />)
    const rows = screen.getAllByTestId('products-list-row')
    expect(rows.length).toBe(views.length)
    expect(rows[0]!.getAttribute('data-selected')).toBe('true')
  })

  it('ProductDetailPanel renders with actions', () => {
    const p = toProductView(productsSampleSeed[0]!)
    render(<ProductDetailPanel product={p} onAction={() => undefined} />)
    expect(screen.getByTestId('products-detail-title').textContent).toBe(p.name)
    expect(screen.getByTestId('product-action-archive')).toBeTruthy()
    expect(screen.getByTestId('product-action-outOfStock')).toBeTruthy()
  })

  it('ProductVariantsPanel renders', () => {
    const p = toProductView(productsSampleSeed[0]!)
    render(<ProductVariantsPanel product={p} />)
    expect(screen.getAllByTestId('products-variants-row').length).toBe(p.variants.length)
  })

  it('ProductImagesPanel renders', () => {
    const p = toProductView(productsSampleSeed[0]!)
    render(<ProductImagesPanel product={p} />)
    expect(screen.getAllByTestId('products-images-row').length).toBe(p.images.length)
  })

  it('ProductSeoPanel renders', () => {
    const p = toProductView(productsSampleSeed[0]!)
    render(<ProductSeoPanel product={p} />)
    expect(screen.getByTestId('products-seo-panel')).toBeTruthy()
  })

  it('ProductSummaryPanel renders', () => {
    render(<ProductSummaryPanel summary={{ totalProducts: 1, totalVariants: 1, formattedTotalInventory: '10', formattedTotalValue: '$100', activeCount: 1, draftCount: 0, archivedCount: 0, lowStockCount: 0, outOfStockCount: 0, summary: 'x', tone: 'success' }} />)
    expect(screen.getByTestId('products-summary')).toBeTruthy()
    expect(screen.getByTestId('summary-active').textContent).toContain('1')
  })

  it('ProductsTabBar marks active tab', () => {
    const tabs = [
      { key: 'overview' as const, label: 'Overview', description: 'o', tone: 'info' as const },
      { key: 'variants' as const, label: 'Variants', description: 'v', tone: 'info' as const },
    ]
    render(<ProductsTabBar active="variants" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-variants').getAttribute('data-active')).toBe('true')
  })

  it('ProductsPage renders and switches tabs', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    render(<ProductsPage />)
    expect(screen.getByTestId('products-page')).toBeTruthy()
    expect(screen.getByTestId('products-summary')).toBeTruthy()
    act(() => { useProductsStore.getState().select(productsSampleSeed[0]!.id) })
    act(() => { useProductsStore.getState().setActiveTab('variants') })
    expect(screen.getByTestId('products-variants-panel')).toBeTruthy()
    act(() => { useProductsStore.getState().setActiveTab('images') })
    expect(screen.getByTestId('products-images-panel')).toBeTruthy()
    act(() => { useProductsStore.getState().setActiveTab('seo') })
    expect(screen.getByTestId('products-seo-panel')).toBeTruthy()
  })

  it('ProductsPage filters narrow list', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    render(<ProductsPage />)
    act(() => { useProductsStore.getState().setStatusFilter('active') })
    const rows = screen.getAllByTestId('products-list-row')
    rows.forEach((r) => expect(r.querySelector('[data-testid^="product-status-"]')?.getAttribute('data-tone')).toBe('success'))
  })

  it('ProductsPage search narrows list', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    render(<ProductsPage />)
    act(() => { useProductsStore.getState().setSearchTerm(productsSampleSeed[0]!.sku) })
    const rows = screen.getAllByTestId('products-list-row')
    expect(rows.length).toBe(1)
  })

  it('ProductsPage action click calls store', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    act(() => { useProductsStore.getState().select(productsSampleSeed[0]!.id) })
    render(<ProductsPage />)
    act(() => { screen.getByTestId('product-action-archive').click() })
    const products = useProductsStore.getState().products
    expect(products.find((p) => p.id === productsSampleSeed[0]!.id)?.status).toBe('archived')
  })

  it('ProductsPage no selection', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    render(<ProductsPage />)
    expect(screen.getByTestId('products-no-selection')).toBeTruthy()
  })
})

describe('useProductsStore', () => {
  beforeEach(() => { _resetForTests(); useProductsStore.getState().reset() })
  afterEach(() => { useProductsStore.getState().reset() })

  it('starts empty', () => {
    const s = useProductsStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.products).toEqual([])
    expect(s.activeTab).toBe('overview')
  })

  it('hydrate populates view', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    const s = useProductsStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.products.length).toBe(8)
    expect(s.totalProducts).toBe(8)
    expect(s.totalInventory).toBeGreaterThan(0)
  })

  it('select / setActiveTab / filters / search', () => {
    const fn = useProductsStore.getState()
    fn.select('x')
    expect(useProductsStore.getState().selectedId).toBe('x')
    fn.setActiveTab('variants')
    expect(useProductsStore.getState().activeTab).toBe('variants')
    fn.setStatusFilter('active')
    fn.setTypeFilter('physical')
    fn.setVisibilityFilter('visible')
    fn.setSearchTerm('q')
    const s = useProductsStore.getState()
    expect(s.statusFilter).toBe('active')
    expect(s.typeFilter).toBe('physical')
    expect(s.visibilityFilter).toBe('visible')
    expect(s.searchTerm).toBe('q')
  })

  it('create / update / activate / archive / discontinue / unpublish', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    const p = useProductsStore.getState().create({ sku: 'NEW-1', name: 'New Product', price: 50 })
    expect(p.status).toBe('draft')
    useProductsStore.getState().update(p.id, { name: 'Renamed' })
    useProductsStore.getState().activate(p.id)
    expect(useProductsStore.getState().products.find((x) => x.id === p.id)?.status).toBe('active')
    useProductsStore.getState().archive(p.id)
    useProductsStore.getState().unpublish(p.id)
    useProductsStore.getState().activate(p.id)
    useProductsStore.getState().discontinue(p.id)
    expect(useProductsStore.getState().products.find((x) => x.id === p.id)?.status).toBe('discontinued')
  })

  it('adjustInventory / reserve / addImage / addVariant', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    const p = useProductsStore.getState().products[0]!
    useProductsStore.getState().adjustInventory(p.id, 10)
    expect(useProductsStore.getState().products.find((x) => x.id === p.id)?.inventory.quantity).toBe(p.inventory.quantity + 10)
    useProductsStore.getState().reserve(p.id, 5)
    expect(useProductsStore.getState().products.find((x) => x.id === p.id)?.inventory.reserved).toBe(p.inventory.reserved + 5)
    useProductsStore.getState().addImage(p.id, { url: 'https://x', altText: 'A' })
    useProductsStore.getState().addVariant(p.id, { sku: 'NEW-V', name: 'V', optionValues: {}, price: 10 })
  })

  it('remove / refresh', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    const p = useProductsStore.getState().products[0]!
    useProductsStore.getState().archive(p.id)
    useProductsStore.getState().remove(p.id)
    expect(useProductsStore.getState().products.find((x) => x.id === p.id)).toBeUndefined()
    useProductsStore.getState().refresh()
    expect(useProductsStore.getState().hydrated).toBe(true)
  })

  it('reset clears', () => {
    useProductsStore.getState().hydrate(buildProductStoreSample())
    useProductsStore.getState().setSearchTerm('x')
    useProductsStore.getState().setActiveTab('variants')
    useProductsStore.getState().reset()
    const s = useProductsStore.getState()
    expect(s.searchTerm).toBe('')
    expect(s.activeTab).toBe('overview')
    expect(s.statusFilter).toBe('all')
    expect(s.selectedId).toBeNull()
    expect(s.hydrated).toBe(false)
  })

  it('buildProductSeed length', () => {
    expect(buildProductSeed().length).toBe(8)
    expect(buildProduct().sku).toBe('SKU-001')
  })
})
