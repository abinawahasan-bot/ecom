'use client'
import { formatCustomerCurrency } from './customers-ui-helpers'
import type { CustomerView } from './customers-client-store'

export function CustomerSummaryCards({ items }: { items: CustomerView[] }) {
  const total = items.length
  const totalRevenue = items.reduce((s, c) => s + c.totalSpent, 0)
  const active = items.filter((c) => c.status === 'active').length
  const avg = total > 0 ? totalRevenue / total : 0
  return (
    <div data-testid="customer-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}><p>Total</p><h3 data-testid="summary-total">{total}</h3></div>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}><p>Active</p><h3 data-testid="summary-active">{active}</h3></div>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}><p>Revenue</p><h3 data-testid="summary-revenue">{formatCustomerCurrency(totalRevenue, items[0]?.currency ?? 'USD')}</h3></div>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}><p>Avg LTV</p><h3 data-testid="summary-avg">{formatCustomerCurrency(avg, items[0]?.currency ?? 'USD')}</h3></div>
    </div>
  )
}
