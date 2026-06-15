'use client'
import { CustomerAvatar } from './CustomerAvatar'
import { CustomerLifetimeValue } from './CustomerLifetimeValue'
import { CustomerStatusBadge, CustomerTierBadge } from './CustomerStatusBadge'
import type { CustomerView } from './customers-client-store'

export function CustomerTable({ items, onSelect, selectedId }: { items: CustomerView[]; onSelect: (id: string) => void; selectedId: string | null }) {
  return (
    <table data-testid="customer-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr><th>Customer</th><th>Email</th><th>Status</th><th>Tier</th><th>Orders</th><th>Lifetime</th><th>Tags</th></tr>
      </thead>
      <tbody>
        {items.map((c) => (
          <tr key={c.id} onClick={() => onSelect(c.id)} data-selected={selectedId === c.id} aria-selected={selectedId === c.id} data-testid="customer-row">
            <td><CustomerAvatar customer={c} /> {c.firstName} {c.lastName}</td>
            <td>{c.email}</td>
            <td><CustomerStatusBadge status={c.status} /></td>
            <td><CustomerTierBadge tier={c.tier} /></td>
            <td>{c.totalOrders}</td>
            <td><CustomerLifetimeValue totalSpent={c.totalSpent} currency={c.currency} /></td>
            <td>{c.tags.join(', ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
