'use client'

import { useMemo } from 'react'
import { useProductsStore } from './products-store'
import type { ProductView } from './products-types'
import { buildProductSummary, toProductView } from './products-types'
import { ProductKpiGrid } from './ProductsKpiCard'
import { ProductDetailPanel, ProductImagesPanel, ProductListPanel, ProductSeoPanel, ProductSummaryPanel, ProductVariantsPanel } from './ProductsPanels'
import { ProductsTabBar } from './ProductsTabBar'

export function ProductsPage() {
  const products = useProductsStore((s) => s.products)
  const totalProducts = useProductsStore((s) => s.totalProducts)
  const totalVariants = useProductsStore((s) => s.totalVariants)
  const totalInventory = useProductsStore((s) => s.totalInventory)
  const totalValue = useProductsStore((s) => s.totalValue)
  const activeCount = useProductsStore((s) => s.activeCount)
  const draftCount = useProductsStore((s) => s.draftCount)
  const archivedCount = useProductsStore((s) => s.archivedCount)
  const lowStockCount = useProductsStore((s) => s.lowStockCount)
  const activeTab = useProductsStore((s) => s.activeTab)
  const statusFilter = useProductsStore((s) => s.statusFilter)
  const typeFilter = useProductsStore((s) => s.typeFilter)
  const visibilityFilter = useProductsStore((s) => s.visibilityFilter)
  const searchTerm = useProductsStore((s) => s.searchTerm)
  const selectedId = useProductsStore((s) => s.selectedId)
  const setActiveTab = useProductsStore((s) => s.setActiveTab)
  const setStatusFilter = useProductsStore((s) => s.setStatusFilter)
  const setTypeFilter = useProductsStore((s) => s.setTypeFilter)
  const setVisibilityFilter = useProductsStore((s) => s.setVisibilityFilter)
  const setSearchTerm = useProductsStore((s) => s.setSearchTerm)
  const select = useProductsStore((s) => s.select)
  const activate = useProductsStore((s) => s.activate)
  const archive = useProductsStore((s) => s.archive)
  const discontinue = useProductsStore((s) => s.discontinue)
  const markOutOfStock = useProductsStore((s) => s.markOutOfStock)
  const unpublish = useProductsStore((s) => s.unpublish)

  const summary = buildProductSummary({ totalProducts, totalVariants, totalInventory, totalValue, activeCount, draftCount, archivedCount, lowStockCount, outOfStockCount: 0 })

  const filtered = useMemo(() => products.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    if (typeFilter !== 'all' && p.type !== typeFilter) return false
    if (visibilityFilter !== 'all' && p.visibility !== visibilityFilter) return false
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q) && !p.categoryList.toLowerCase().includes(q)) return false
    }
    return true
  }), [products, statusFilter, typeFilter, visibilityFilter, searchTerm])

  const selected: ProductView | undefined = selectedId ? products.find((p) => p.id === selectedId) : undefined

  const tabs = [
    { key: 'overview' as const, label: 'Overview', description: 'o', tone: 'info' as const },
    { key: 'variants' as const, label: 'Variants', description: 'v', badge: selected?.variants.length ?? 0, tone: 'info' as const },
    { key: 'images' as const, label: 'Images', description: 'i', badge: selected?.images.length ?? 0, tone: 'info' as const },
    { key: 'seo' as const, label: 'SEO', description: 's', tone: 'info' as const },
  ]

  function handleAction(action: string) {
    if (!selected) return
    try {
      if (action === 'activate') activate(selected.id)
      else if (action === 'archive') archive(selected.id)
      else if (action === 'discontinue') discontinue(selected.id)
      else if (action === 'outOfStock') markOutOfStock(selected.id)
      else if (action === 'unpublish') unpublish(selected.id)
    } catch { /* swallow */ }
  }

  return (
    <div data-testid="products-page" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>Products</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <input data-testid="products-search" type="search" placeholder="Search…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }} />
          <select data-testid="products-status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as never)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
            <option value="all">All statuses</option>
            {['draft','active','archived','out_of_stock','discontinued'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select data-testid="products-type-filter" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as never)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
            <option value="all">All types</option>
            {['physical','digital','bundle','subscription','service'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select data-testid="products-visibility-filter" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value as never)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
            <option value="all">All visibilities</option>
            {['visible','hidden','catalog_only','search_only'].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
      </header>

      <ProductSummaryPanel summary={summary} />

      <ProductKpiGrid kpis={[
        { key: 'total', label: 'Total', value: String(totalProducts), tone: 'info' },
        { key: 'active', label: 'Active', value: String(activeCount), tone: 'success' },
        { key: 'draft', label: 'Draft', value: String(draftCount), tone: 'neutral' },
        { key: 'low', label: 'Low Stock', value: String(lowStockCount), tone: 'warning' },
      ]} />

      <ProductsTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />

      {activeTab === 'overview' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <h2 style={{ marginTop: 0 }}>Products</h2>
            <ProductListPanel products={filtered} onSelect={select} selectedId={selectedId} />
          </div>
          <div>
            {selected ? <ProductDetailPanel product={selected} onAction={handleAction} /> : <div data-testid="products-no-selection" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>Select a product to see details</div>}
          </div>
        </div>
      ) : null}
      {activeTab === 'variants' && selected ? <ProductVariantsPanel product={selected} /> : null}
      {activeTab === 'images' && selected ? <ProductImagesPanel product={selected} /> : null}
      {activeTab === 'seo' && selected ? <ProductSeoPanel product={selected} /> : null}
    </div>
  )
}
