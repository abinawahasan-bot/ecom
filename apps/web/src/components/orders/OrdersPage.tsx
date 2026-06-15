'use client'

import { useMemo } from 'react'
import { useOrdersStore } from './orders-store'
import type { OrderView } from './orders-types'
import { buildOrderSummary, toOrderView } from './orders-types'
import { OrderKpiGrid } from './OrdersKpiCard'
import { OrderAddressesPanel, OrderDetailPanel, OrderItemsPanel, OrderListPanel, OrderSummaryPanel, OrderTimelinePanel } from './OrdersPanels'
import { OrdersTabBar } from './OrdersTabBar'

export function OrdersPage() {
  const orders = useOrdersStore((s) => s.orders)
  const totalOrders = useOrdersStore((s) => s.totalOrders)
  const totalRevenue = useOrdersStore((s) => s.totalRevenue)
  const byStatus = useOrdersStore((s) => s.byStatus)
  const byPayment = useOrdersStore((s) => s.byPayment)
  const activeTab = useOrdersStore((s) => s.activeTab)
  const statusFilter = useOrdersStore((s) => s.statusFilter)
  const paymentFilter = useOrdersStore((s) => s.paymentFilter)
  const searchTerm = useOrdersStore((s) => s.searchTerm)
  const selectedId = useOrdersStore((s) => s.selectedId)
  const setActiveTab = useOrdersStore((s) => s.setActiveTab)
  const setStatusFilter = useOrdersStore((s) => s.setStatusFilter)
  const setPaymentFilter = useOrdersStore((s) => s.setPaymentFilter)
  const setSearchTerm = useOrdersStore((s) => s.setSearchTerm)
  const select = useOrdersStore((s) => s.select)
  const confirm = useOrdersStore((s) => s.confirm)
  const process = useOrdersStore((s) => s.process)
  const ship = useOrdersStore((s) => s.ship)
  const deliver = useOrdersStore((s) => s.deliver)
  const cancel = useOrdersStore((s) => s.cancel)
  const refund = useOrdersStore((s) => s.refund)
  const returnOrder = useOrdersStore((s) => s.return)

  const summary = buildOrderSummary({ totalOrders, totalRevenue, byStatus, byPayment })

  const filtered = useMemo(() => orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false
    if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      if (!o.orderNumber.toLowerCase().includes(q) && !o.customerName.toLowerCase().includes(q) && !o.customerEmail.toLowerCase().includes(q)) return false
    }
    return true
  }), [orders, statusFilter, paymentFilter, searchTerm])

  const selected: OrderView | undefined = selectedId ? orders.find((o) => o.id === selectedId) : undefined

  const tabs = [
    { key: 'overview' as const, label: 'Overview', description: 'o', badge: totalOrders, tone: 'info' as const },
    { key: 'timeline' as const, label: 'Timeline', description: 't', badge: selected?.timeline.length ?? 0, tone: 'info' as const },
    { key: 'items' as const, label: 'Items', description: 'i', badge: selected?.items.length ?? 0, tone: 'info' as const },
    { key: 'addresses' as const, label: 'Addresses', description: 'a', tone: 'info' as const },
  ]

  function handleAction(action: string) {
    if (!selected) return
    try {
      if (action === 'confirm') confirm(selected.id)
      else if (action === 'process') process(selected.id)
      else if (action === 'ship') ship(selected.id)
      else if (action === 'deliver') deliver(selected.id)
      else if (action === 'cancel') cancel(selected.id)
      else if (action === 'refund') refund(selected.id)
      else if (action === 'return') returnOrder(selected.id)
    } catch { /* swallow */ }
  }

  return (
    <div data-testid="orders-page" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>Orders</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <input data-testid="orders-search" type="search" placeholder="Search…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }} />
          <select data-testid="orders-status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as never)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
            <option value="all">All statuses</option>
            {['cart','pending','confirmed','processing','shipped','delivered','cancelled','refunded','returned'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select data-testid="orders-payment-filter" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value as never)} style={{ padding: '6px 10px', border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
            <option value="all">All payments</option>
            {['unpaid','pending','paid','partially_refunded','refunded','failed'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </header>

      <OrderSummaryPanel summary={summary} />

      <OrderKpiGrid kpis={[
        { key: 'orders', label: 'Orders', value: String(totalOrders), tone: 'info' },
        { key: 'revenue', label: 'Revenue', value: summary.formattedRevenue, tone: 'success' },
        { key: 'avg', label: 'AOV', value: summary.formattedAov, tone: 'info' },
        { key: 'pending', label: 'Pending', value: String(summary.pendingCount), tone: 'warning' },
      ]} />

      <OrdersTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />

      {activeTab === 'overview' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <h2 style={{ marginTop: 0 }}>Orders</h2>
            <OrderListPanel orders={filtered} onSelect={select} selectedId={selectedId} />
          </div>
          <div>
            {selected ? <OrderDetailPanel order={selected} onAction={handleAction} /> : <div data-testid="orders-no-selection" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>Select an order to see details</div>}
          </div>
        </div>
      ) : null}
      {activeTab === 'timeline' && selected ? <OrderTimelinePanel order={selected} /> : null}
      {activeTab === 'items' && selected ? <OrderItemsPanel order={selected} /> : null}
      {activeTab === 'addresses' && selected ? <OrderAddressesPanel order={selected} /> : null}
    </div>
  )
}

export { toOrderView }
