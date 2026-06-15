import type { OrderView } from './orders-types'
import { ToneBadge } from './ToneBadge'

export function OrderKpiCard({ kpi, testId }: { kpi: { key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }; testId?: string }) {
  return (
    <div data-testid={testId ?? 'orders-kpi-card'} data-key={kpi.key} style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 180 }}>
      <span style={{ fontSize: 12, color: 'var(--color-text-muted, #6b7280)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{kpi.label}</span>
      <span data-testid={`${testId ?? 'orders-kpi-card'}-value`} style={{ fontSize: 24, fontWeight: 600 }}>{kpi.value}</span>
      {kpi.sub ? <span style={{ fontSize: 12, color: 'var(--color-text-muted, #6b7280)' }}>{kpi.sub}</span> : null}
      <ToneBadge label={kpi.tone} tone={kpi.tone} testId={`${testId ?? 'orders-kpi-card'}-tone`} />
    </div>
  )
}

export function OrderKpiGrid({ kpis }: { kpis: Array<{ key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }> }) {
  if (kpis.length === 0) return <div data-testid="empty-kpis" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No metrics available</div>
  return (
    <div data-testid="orders-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      {kpis.map((k) => <OrderKpiCard key={k.key} kpi={k} />)}
    </div>
  )
}

export function buildKpisFromView(s: OrderView): Array<{ key: string; label: string; value: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; sub?: string }> {
  return [
    { key: 'total', label: 'Total', value: s.formattedTotal, tone: s.statusTone, sub: s.statusLabel },
    { key: 'items', label: 'Items', value: String(s.itemCount), tone: 'info', sub: `${s.items.length} line${s.items.length === 1 ? '' : 's'}` },
    { key: 'payment', label: 'Payment', value: s.paymentStatusLabel, tone: s.paymentTone, sub: s.formattedTotal },
    { key: 'fulfillment', label: 'Fulfillment', value: s.fulfillmentStatusLabel, tone: s.fulfillmentTone, sub: s.statusLabel },
  ]
}
