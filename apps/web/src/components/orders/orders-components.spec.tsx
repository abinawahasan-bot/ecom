import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useOrdersStore } from './orders-store'
import { buildOrderStoreSample, ordersSampleSeed } from './orders-sample-data'
import { buildOrder, buildOrderSeed } from './orders-test-fixtures'
import { toOrderView } from './orders-types'
import { OrderKpiCard, OrderKpiGrid, buildKpisFromView } from './OrdersKpiCard'
import { OrderAddressesPanel, OrderDetailPanel, OrderItemsPanel, OrderListPanel, OrderSummaryPanel, OrderTimelinePanel } from './OrdersPanels'
import { OrdersTabBar } from './OrdersTabBar'
import { OrdersPage } from './OrdersPage'
import { ToneBadge } from './ToneBadge'

beforeEach(() => { _resetForTests(); useOrdersStore.getState().reset() })
afterEach(() => { useOrdersStore.getState().reset() })

describe('orders components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('OrderKpiCard renders', () => {
    const o = toOrderView(ordersSampleSeed[0]!)
    render(<OrderKpiCard kpi={{ key: 'total', label: 'Total', value: o.formattedTotal, tone: o.statusTone }} testId="kc" />)
    expect(screen.getByTestId('kc').getAttribute('data-key')).toBe('total')
    expect(screen.getByTestId('kc-value').textContent).toBe('$180.00')
  })

  it('OrderKpiGrid empty + populated', () => {
    const { rerender } = render(<OrderKpiGrid kpis={[]} />)
    expect(screen.getByTestId('empty-kpis')).toBeTruthy()
    const o = toOrderView(ordersSampleSeed[0]!)
    rerender(<OrderKpiGrid kpis={buildKpisFromView(o)} />)
    expect(screen.getByTestId('orders-kpi-grid')).toBeTruthy()
  })

  it('OrderListPanel empty + populated with selection', () => {
    const { rerender } = render(<OrderListPanel orders={[]} onSelect={() => undefined} selectedId={null} />)
    expect(screen.getByTestId('empty-orders')).toBeTruthy()
    const views = ordersSampleSeed.map(toOrderView)
    rerender(<OrderListPanel orders={views} onSelect={() => undefined} selectedId={views[0]!.id} />)
    const rows = screen.getAllByTestId('orders-list-row')
    expect(rows.length).toBe(views.length)
    expect(rows[0]!.getAttribute('data-selected')).toBe('true')
  })

  it('OrderDetailPanel renders with actions', () => {
    const o = toOrderView(ordersSampleSeed[0]!)
    render(<OrderDetailPanel order={o} onAction={() => undefined} />)
    expect(screen.getByTestId('orders-detail-title').textContent).toBe(o.orderNumber)
    expect(screen.getByTestId('order-action-confirm')).toBeTruthy()
    expect(screen.getByTestId('order-action-cancel')).toBeTruthy()
  })

  it('OrderTimelinePanel renders', () => {
    const o = toOrderView(ordersSampleSeed[0]!)
    render(<OrderTimelinePanel order={o} />)
    expect(screen.getAllByTestId('orders-timeline-row').length).toBe(o.timeline.length)
  })

  it('OrderItemsPanel renders', () => {
    const o = toOrderView(ordersSampleSeed[0]!)
    render(<OrderItemsPanel order={o} />)
    expect(screen.getAllByTestId('orders-items-row').length).toBe(o.items.length)
  })

  it('OrderAddressesPanel renders', () => {
    const o = toOrderView(ordersSampleSeed[0]!)
    render(<OrderAddressesPanel order={o} />)
    expect(screen.getByTestId('shipping-address')).toBeTruthy()
    expect(screen.getByTestId('billing-address')).toBeTruthy()
  })

  it('OrderSummaryPanel renders', () => {
    render(<OrderSummaryPanel summary={{ totalOrders: 1, formattedRevenue: '$100', pendingCount: 1, paidCount: 0, shippedCount: 0, deliveredCount: 0, cancelledCount: 0, refundedCount: 0, returnedCount: 0, formattedAov: '$100', summary: 'x', tone: 'success' }} />)
    expect(screen.getByTestId('orders-summary')).toBeTruthy()
    expect(screen.getByTestId('summary-pending').textContent).toContain('1')
  })

  it('OrdersTabBar marks active tab', () => {
    const tabs = [
      { key: 'overview' as const, label: 'Overview', description: 'o', tone: 'info' as const },
      { key: 'timeline' as const, label: 'Timeline', description: 't', tone: 'info' as const },
    ]
    render(<OrdersTabBar active="timeline" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-timeline').getAttribute('data-active')).toBe('true')
  })

  it('OrdersPage renders and switches tabs', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    render(<OrdersPage />)
    expect(screen.getByTestId('orders-page')).toBeTruthy()
    expect(screen.getByTestId('orders-summary')).toBeTruthy()
    act(() => { useOrdersStore.getState().select(ordersSampleSeed[0]!.id) })
    act(() => { useOrdersStore.getState().setActiveTab('timeline') })
    expect(screen.getByTestId('orders-timeline-panel')).toBeTruthy()
    act(() => { useOrdersStore.getState().setActiveTab('items') })
    expect(screen.getByTestId('orders-items-panel')).toBeTruthy()
    act(() => { useOrdersStore.getState().setActiveTab('addresses') })
    expect(screen.getByTestId('orders-addresses-panel')).toBeTruthy()
  })

  it('OrdersPage filters narrow list', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    render(<OrdersPage />)
    act(() => { useOrdersStore.getState().setStatusFilter('pending') })
    const rows = screen.getAllByTestId('orders-list-row')
    rows.forEach((r) => expect(r.querySelector('[data-testid^="order-status-"]')?.getAttribute('data-tone')).toBe('warning'))
  })

  it('OrdersPage search narrows list', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    render(<OrdersPage />)
    act(() => { useOrdersStore.getState().setSearchTerm(ordersSampleSeed[0]!.orderNumber) })
    const rows = screen.getAllByTestId('orders-list-row')
    expect(rows.length).toBe(1)
  })

  it('OrdersPage action click calls store', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    act(() => { useOrdersStore.getState().select(ordersSampleSeed[0]!.id) })
    render(<OrdersPage />)
    act(() => { screen.getByTestId('order-action-confirm').click() })
    const orders = useOrdersStore.getState().orders
    expect(orders.find((o) => o.id === ordersSampleSeed[0]!.id)?.status).toBe('confirmed')
  })

  it('OrdersPage no selection', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    render(<OrdersPage />)
    expect(screen.getByTestId('orders-no-selection')).toBeTruthy()
  })
})

describe('useOrdersStore', () => {
  beforeEach(() => { _resetForTests(); useOrdersStore.getState().reset() })
  afterEach(() => { useOrdersStore.getState().reset() })

  it('starts empty', () => {
    const s = useOrdersStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.orders).toEqual([])
    expect(s.activeTab).toBe('overview')
  })

  it('hydrate populates view', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    const s = useOrdersStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.orders.length).toBe(8)
    expect(s.totalOrders).toBe(8)
    expect(s.totalRevenue).toBeGreaterThan(0)
  })

  it('select / setActiveTab / setStatusFilter / setPaymentFilter / setSearchTerm', () => {
    const fn = useOrdersStore.getState()
    fn.select('x')
    expect(useOrdersStore.getState().selectedId).toBe('x')
    fn.setActiveTab('timeline')
    expect(useOrdersStore.getState().activeTab).toBe('timeline')
    fn.setStatusFilter('pending')
    expect(useOrdersStore.getState().statusFilter).toBe('pending')
    fn.setPaymentFilter('paid')
    expect(useOrdersStore.getState().paymentFilter).toBe('paid')
    fn.setSearchTerm('q')
    expect(useOrdersStore.getState().searchTerm).toBe('q')
  })

  it('create / confirm / cancel', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    const addr = { fullName: 'X', line1: '1', city: 'C', postalCode: '00000', country: 'US' }
    const o = useOrdersStore.getState().create({ customerEmail: 'x@y.co', customerName: 'X', items: [{ id: 'i1', sku: 'S', name: 'N', quantity: 1, unitPrice: 10, totalPrice: 10, reason: 'purchase' }], shippingAddress: addr })
    expect(o.status).toBe('pending')
    useOrdersStore.getState().confirm(o.id)
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.status).toBe('confirmed')
    useOrdersStore.getState().cancel(o.id)
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.status).toBe('cancelled')
  })

  it('process / ship / deliver', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    const o = useOrdersStore.getState().orders[0]!
    useOrdersStore.getState().confirm(o.id)
    useOrdersStore.getState().process(o.id)
    useOrdersStore.getState().ship(o.id)
    useOrdersStore.getState().deliver(o.id)
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.status).toBe('delivered')
  })

  it('setPayment / setFulfillment / appendNote', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    const o = useOrdersStore.getState().orders[0]!
    useOrdersStore.getState().setPayment(o.id, 'paid')
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.paymentStatus).toBe('paid')
    useOrdersStore.getState().setFulfillment(o.id, 'fulfilled')
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.fulfillmentStatus).toBe('fulfilled')
    useOrdersStore.getState().appendNote(o.id, 'hello', 'admin')
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)?.timeline.length).toBe(2)
  })

  it('remove / refund / return', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    const o = useOrdersStore.getState().orders[0]!
    useOrdersStore.getState().cancel(o.id)
    useOrdersStore.getState().remove(o.id)
    expect(useOrdersStore.getState().orders.find((x) => x.id === o.id)).toBeUndefined()
    const processing = useOrdersStore.getState().orders.find((x) => x.status === 'processing')!
    useOrdersStore.getState().refund(processing.id)
    expect(useOrdersStore.getState().orders.find((x) => x.id === processing.id)?.status).toBe('refunded')
  })

  it('reset clears', () => {
    useOrdersStore.getState().hydrate(buildOrderStoreSample())
    useOrdersStore.getState().setSearchTerm('x')
    useOrdersStore.getState().setActiveTab('timeline')
    useOrdersStore.getState().reset()
    const s = useOrdersStore.getState()
    expect(s.searchTerm).toBe('')
    expect(s.activeTab).toBe('overview')
    expect(s.statusFilter).toBe('all')
    expect(s.selectedId).toBeNull()
  })

  it('buildOrderSeed length', () => {
    expect(buildOrderSeed().length).toBe(8)
    expect(buildOrder().orderNumber).toBe('ORD-000001')
  })
})
