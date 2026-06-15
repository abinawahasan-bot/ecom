'use client'
import { Button } from '@/components/ui/button'
import { CustomerAddressDialog } from './CustomerAddressDialog'
import { CustomerCreateDialog } from './CustomerCreateDialog'
import { CustomerDetailPanel } from './CustomerDetailPanel'
import { CustomerFilters } from './CustomerFilters'
import { CustomerNoteDialog } from './CustomerNoteDialog'
import { CustomerSummaryCards } from './CustomerSummaryCards'
import { CustomerTable } from './CustomerTable'
import { addAddressAction, addNoteAction, createCustomerAction, deleteCustomerAction, getCustomerStatsView } from './customers-client-store'
import { useCustomerList, customerClient } from './useCustomerView'

export function CustomerAdminConsole() {
  const list = useCustomerList()
  const s = customerClient.getState()
  const stats = getCustomerStatsView(customerClient)
  return (
    <section data-testid="customer-admin-console" style={{ display: 'grid', gap: 16 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h1>Customers</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button onClick={s.openCreate} data-testid="customer-open-create">New customer</Button>
          {s.selectedId && <Button variant="secondary" onClick={s.openNote} data-testid="customer-open-note">Add note</Button>}
          {s.selectedId && <Button variant="secondary" onClick={s.openAddress} data-testid="customer-open-address">Add address</Button>}
          {s.selectedId && <Button variant="danger" onClick={() => { if (s.selectedId) deleteCustomerAction(customerClient, s.selectedId) }} data-testid="customer-delete">Delete</Button>}
        </div>
      </header>
      <CustomerSummaryCards items={list} />
      <CustomerFilters query={s.query} onQueryChange={s.setQuery} statusFilter={s.statusFilter} onStatusFilterChange={s.setStatusFilter} tierFilter={s.tierFilter} onTierFilterChange={s.setTierFilter} />
      <CustomerTable items={list} onSelect={s.select} selectedId={s.selectedId} />
      <p data-testid="customer-stats">Total {stats.total} · Active {stats.byStatus.active} · Revenue {stats.totalRevenue.toFixed(2)}</p>
      {s.selectedId && <CustomerDetailPanel id={s.selectedId} onClose={() => s.select(null)} />}
      <CustomerCreateDialog open={s.isCreateOpen} onClose={s.closeCreate} onSubmit={(input) => createCustomerAction(customerClient, input)} />
      <CustomerNoteDialog open={s.isNoteDialogOpen} onClose={s.closeNote} onSubmit={(body, authorId, authorName, pinned) => { if (s.selectedId) addNoteAction(customerClient, s.selectedId, body, authorId, authorName, pinned) }} />
      <CustomerAddressDialog open={s.isAddressDialogOpen} onClose={s.closeAddress} onSubmit={(a) => { if (s.selectedId) addAddressAction(customerClient, s.selectedId, a) }} />
    </section>
  )
}
