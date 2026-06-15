'use client'
import { Input } from '@/components/ui/input'
import { CUSTOMERS_CONFIG } from '@/lib/customers/customers-config'
import type { CustomerStatus, CustomerTier } from '@/lib/customers/customers-types'

export function CustomerFilters({
  query, onQueryChange, statusFilter, onStatusFilterChange, tierFilter, onTierFilterChange,
}: {
  query: string
  onQueryChange: (v: string) => void
  statusFilter: CustomerStatus | 'all'
  onStatusFilterChange: (v: CustomerStatus | 'all') => void
  tierFilter: CustomerTier | 'all'
  onTierFilterChange: (v: CustomerTier | 'all') => void
}) {
  return (
    <div data-testid="customer-filters" style={{ display: 'flex', gap: 8 }}>
      <Input aria-label="Search customers" placeholder="Search…" value={query} onChange={(e) => onQueryChange(e.target.value)} />
      <select aria-label="Filter by status" value={statusFilter} onChange={(e) => onStatusFilterChange(e.target.value as CustomerStatus | 'all')} data-testid="filter-status">
        <option value="all">All statuses</option>
        {CUSTOMERS_CONFIG.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select aria-label="Filter by tier" value={tierFilter} onChange={(e) => onTierFilterChange(e.target.value as CustomerTier | 'all')} data-testid="filter-tier">
        <option value="all">All tiers</option>
        {CUSTOMERS_CONFIG.tiers.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    </div>
  )
}
