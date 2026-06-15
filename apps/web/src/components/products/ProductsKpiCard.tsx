import type { ProductView } from './products-types'
import { ToneBadge } from './ToneBadge'

export function ProductKpiCard({ kpi, testId }: { kpi: { key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }; testId?: string }) {
  return (
    <div data-testid={testId ?? 'products-kpi-card'} data-key={kpi.key} style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 180 }}>
      <span style={{ fontSize: 12, color: 'var(--color-text-muted, #6b7280)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{kpi.label}</span>
      <span data-testid={`${testId ?? 'products-kpi-card'}-value`} style={{ fontSize: 24, fontWeight: 600 }}>{kpi.value}</span>
      {kpi.sub ? <span style={{ fontSize: 12, color: 'var(--color-text-muted, #6b7280)' }}>{kpi.sub}</span> : null}
      <ToneBadge label={kpi.tone} tone={kpi.tone} testId={`${testId ?? 'products-kpi-card'}-tone`} />
    </div>
  )
}

export function ProductKpiGrid({ kpis }: { kpis: Array<{ key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }> }) {
  if (kpis.length === 0) return <div data-testid="empty-kpis" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No metrics available</div>
  return (
    <div data-testid="products-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      {kpis.map((k) => <ProductKpiCard key={k.key} kpi={k} />)}
    </div>
  )
}

export function buildKpisFromView(p: ProductView): Array<{ key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }> {
  return [
    { key: 'price', label: 'Price', value: p.formattedPrice, tone: p.statusTone, sub: p.onSale ? `On sale · was ${p.formattedCompareAtPrice}` : p.statusLabel },
    { key: 'inventory', label: 'Inventory', value: p.formattedTotalInventory, tone: p.outOfStock ? 'danger' : p.lowStock ? 'warning' : 'info', sub: p.outOfStock ? 'Out of stock' : p.lowStock ? 'Low stock' : `${p.inventory.reserved} reserved` },
    { key: 'variants', label: 'Variants', value: String(p.variants.length), tone: 'info', sub: `${p.images.length} images` },
    { key: 'margin', label: 'Margin', value: p.formattedMargin, tone: p.margin > 0 ? 'success' : 'neutral', sub: p.costPrice !== undefined ? 'Cost tracked' : 'No cost' },
  ]
}
