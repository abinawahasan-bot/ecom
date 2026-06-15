import type { ProductView } from './products-types'
import { ToneBadge } from './ToneBadge'
import { buildKpisFromView, ProductKpiCard, ProductKpiGrid } from './ProductsKpiCard'
import { buildProductActions } from './products-types'

export function ProductListPanel({ products, onSelect, selectedId }: { products: ProductView[]; onSelect: (id: string) => void; selectedId: string | null }) {
  if (products.length === 0) return <div data-testid="empty-products" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No products to display</div>
  return (
    <div data-testid="products-list-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {products.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onSelect(p.id)}
          data-testid="products-list-row"
          data-product-id={p.id}
          data-selected={p.id === selectedId}
          style={{
            display: 'grid', gridTemplateColumns: '60px 2fr 1fr 1fr 1fr 1fr', gap: 12, alignItems: 'center',
            padding: 12, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 10, textAlign: 'left',
            background: p.id === selectedId ? 'var(--color-row-selected, #f5f7ff)' : 'transparent', cursor: 'pointer',
          }}
        >
          <span style={{ width: 48, height: 48, borderRadius: 8, background: 'var(--color-image-bg, #f1f3f4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {p.primaryImage ? <img src={p.primaryImage.url} alt={p.primaryImage.altText} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }} /> : '—'}
          </span>
          <span><strong>{p.name}</strong> <em style={{ color: 'var(--color-text-muted, #6b7280)' }}>{p.sku}</em></span>
          <ToneBadge label={p.statusLabel} tone={p.statusTone} testId={`product-status-${p.id}`} />
          <ToneBadge label={p.visibilityLabel} tone={p.visibilityTone} testId={`product-visibility-${p.id}`} />
          <span>{p.formattedPrice}</span>
          <span>{p.formattedTotalInventory} in stock</span>
        </button>
      ))}
    </div>
  )
}

export function ProductDetailPanel({ product, onAction }: { product: ProductView; onAction: (action: string) => void }) {
  return (
    <div data-testid="products-detail-panel" data-product-id={product.id} style={{ display: 'flex', flexDirection: 'column', gap: 16, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <h2 data-testid="products-detail-title" style={{ margin: 0, fontSize: 20 }}>{product.name}</h2>
          <p style={{ margin: '4px 0 0 0', color: 'var(--color-text-muted, #6b7280)' }}>{product.sku} · {product.typeLabel} · {product.vendor}</p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <ToneBadge label={product.statusLabel} tone={product.statusTone} testId="products-detail-status" />
          <ToneBadge label={product.visibilityLabel} tone={product.visibilityTone} testId="products-detail-visibility" />
        </div>
      </div>
      <ProductKpiGrid kpis={buildKpisFromView(product)} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} data-testid="products-detail-actions">
        {buildProductActions(product).map((a) => (
          <button key={a.key} type="button" data-testid={`product-action-${a.key}`} onClick={() => onAction(a.key)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--color-border, #e5e7eb)', background: 'transparent', cursor: 'pointer' }}>{a.label}</button>
        ))}
      </div>
    </div>
  )
}

export function ProductVariantsPanel({ product }: { product: ProductView }) {
  if (product.variants.length === 0) return <div data-testid="empty-variants" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No variants</div>
  return (
    <div data-testid="products-variants-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {product.variantViews.map((v) => (
        <div key={v.id} data-testid="products-variants-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr 1fr 1fr', gap: 12, padding: 10, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
          <span><strong>{v.name}</strong> <em style={{ color: 'var(--color-text-muted, #6b7280)' }}>{v.sku}</em></span>
          <span>{Object.entries(v.optionValues).map(([k, val]) => `${k}: ${val}`).join(' · ')}</span>
          <span>{v.formattedPrice}</span>
          <span>{v.formattedInventory}</span>
          <ToneBadge label={v.inStock ? 'In Stock' : 'Out of Stock'} tone={v.inStock ? 'success' : 'danger'} testId={`variant-stock-${v.id}`} />
        </div>
      ))}
    </div>
  )
}

export function ProductImagesPanel({ product }: { product: ProductView }) {
  if (product.images.length === 0) return <div data-testid="empty-images" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No images</div>
  return (
    <div data-testid="products-images-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
      {product.imageViews.map((i) => (
        <figure key={i.id} data-testid="products-images-row" style={{ margin: 0, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ width: '100%', aspectRatio: '1', background: 'var(--color-image-bg, #f1f3f4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img src={i.url} alt={i.altText} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }} />
          </div>
          <figcaption style={{ padding: 8, fontSize: 12 }}>
            <strong>{i.positionLabel}</strong> · {i.altText || 'No alt text'} · {i.formattedDimensions}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export function ProductSeoPanel({ product }: { product: ProductView }) {
  return (
    <div data-testid="products-seo-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <div style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>SEO</h3>
        <div><strong>Slug:</strong> {product.seo.slug}</div>
        <div><strong>Title:</strong> {product.seo.title ?? '—'}</div>
        <div><strong>Description:</strong> {product.seo.description ?? '—'}</div>
        <div><strong>Keywords:</strong> {product.seo.keywords.join(', ') || '—'}</div>
      </div>
      <div style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Metadata</h3>
        <div><strong>Vendor:</strong> {product.vendor}</div>
        <div><strong>Currency:</strong> {product.currency}</div>
        <div><strong>Taxable:</strong> {product.taxable ? 'Yes' : 'No'}</div>
        <div><strong>Weight:</strong> {product.weight !== undefined ? `${product.weight} kg` : '—'}</div>
        <div><strong>Categories:</strong> {product.categoryList || '—'}</div>
        <div><strong>Tags:</strong> {product.tagList || '—'}</div>
      </div>
    </div>
  )
}

export function ProductSummaryPanel({ summary }: { summary: { totalProducts: number; totalVariants: number; formattedTotalInventory: string; formattedTotalValue: string; activeCount: number; draftCount: number; archivedCount: number; lowStockCount: number; outOfStockCount: number; summary: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' } }) {
  return (
    <div data-testid="products-summary" style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Products Overview</h2>
        <ToneBadge label={summary.tone} tone={summary.tone} testId="products-summary-tone" />
      </div>
      <p data-testid="products-summary-text" style={{ margin: 0, color: 'var(--color-text-muted, #6b7280)' }}>{summary.summary}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }} data-testid="products-summary-counts">
        <span data-testid="summary-active">Active: {summary.activeCount}</span>
        <span data-testid="summary-draft">Draft: {summary.draftCount}</span>
        <span data-testid="summary-archived">Archived: {summary.archivedCount}</span>
        <span data-testid="summary-low">Low Stock: {summary.lowStockCount}</span>
      </div>
    </div>
  )
}

export const ProductKpiCardPanel = ProductKpiCard
