'use client'
import { Button } from '@/components/ui/button'
import { CustomerAvatar } from './CustomerAvatar'
import { CustomerLifetimeValue } from './CustomerLifetimeValue'
import { CustomerStatusBadge, CustomerTierBadge } from './CustomerStatusBadge'
import { getCustomerDisplayName, getCustomerPrimaryAddress } from './customers-ui-helpers'
import { useCustomerView } from './useCustomerView'

export function CustomerDetailPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const customer = useCustomerView(id)
  if (!customer) return null
  const addr = getCustomerPrimaryAddress(customer)
  return (
    <aside data-testid="customer-detail" aria-label="Customer details" style={{ display: 'grid', gap: 12, padding: 16, border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <header style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <CustomerAvatar customer={customer} size="lg" />
        <div>
          <h2>{getCustomerDisplayName(customer)}</h2>
          <p>{customer.email}</p>
        </div>
        <Button variant="secondary" onClick={onClose} data-testid="customer-detail-close">Close</Button>
      </header>
      <section>
        <p><strong>Status:</strong> <CustomerStatusBadge status={customer.status} /></p>
        <p><strong>Tier:</strong> <CustomerTierBadge tier={customer.tier} /></p>
        <p><strong>Currency:</strong> {customer.currency}</p>
        <p><strong>Locale:</strong> {customer.locale}</p>
        <p><strong>Timezone:</strong> {customer.timezone}</p>
      </section>
      <section>
        <h3>Address</h3>
        {addr ? <p>{addr.line1}, {addr.city}, {addr.country}</p> : <p>No address</p>}
      </section>
      <section>
        <h3>Lifetime</h3>
        <p>Orders: {customer.totalOrders}</p>
        <p>Spent: <CustomerLifetimeValue totalSpent={customer.totalSpent} currency={customer.currency} /></p>
        <p>Avg: {customer.avgOrderValue.toFixed(2)}</p>
      </section>
    </aside>
  )
}
