import { create } from 'zustand'
import type { OrderFulfillmentStatus, OrderPaymentStatus, OrderStatus, OrderStore } from '@/lib/orders'
import { addTimelineEvent, cancelOrder, confirmOrder, createOrder, createOrdersStore, deliverOrder, deleteOrder, getOrderById, getOrderStats, processOrder, refundOrder, returnOrder, shipOrder, updateFulfillmentStatus, updatePaymentStatus } from '@/lib/orders'
import { buildOrderSummary, toOrderView } from './orders-types'
import type { OrderView } from './orders-types'

export type OrderTab = 'overview' | 'timeline' | 'items' | 'addresses'

export interface OrderViewState {
  orders: OrderView[]
  selectedId: string | null
  hydrated: boolean
  totalOrders: number
  totalRevenue: number
  byStatus: Record<string, number>
  byPayment: Record<string, number>
  avgOrderValue: number
  pendingCount: number
  paidCount: number
  shippedCount: number
  deliveredCount: number
}

export interface OrderUiState {
  activeTab: OrderTab
  statusFilter: OrderStatus | 'all'
  paymentFilter: OrderPaymentStatus | 'all'
  searchTerm: string
  setActiveTab: (tab: OrderTab) => void
  setStatusFilter: (s: OrderStatus | 'all') => void
  setPaymentFilter: (p: OrderPaymentStatus | 'all') => void
  setSearchTerm: (s: string) => void
  reset: () => void
}

export interface OrderActions {
  hydrate: (store: OrderStore) => void
  select: (id: string | null) => void
  create: (input: Parameters<typeof createOrder>[1]) => OrderView
  confirm: (id: string) => OrderView
  process: (id: string) => OrderView
  ship: (id: string) => OrderView
  deliver: (id: string) => OrderView
  cancel: (id: string) => OrderView
  refund: (id: string) => OrderView
  return: (id: string) => OrderView
  setPayment: (id: string, p: OrderPaymentStatus) => OrderView
  setFulfillment: (id: string, f: OrderFulfillmentStatus) => OrderView
  appendNote: (id: string, description: string, actor: string) => OrderView
  remove: (id: string) => void
  refresh: () => void
}

export type OrderStoreState = OrderViewState & OrderUiState & OrderActions

let _store: OrderStore = createOrdersStore()

function snapshot(): OrderViewState {
  const orders = Array.from(_store.orders.values()).map(toOrderView)
  const stats = getOrderStats(_store)
  const summary = buildOrderSummary(stats)
  return {
    orders,
    selectedId: null,
    hydrated: true,
    totalOrders: summary.totalOrders,
    totalRevenue: summary.totalRevenue,
    byStatus: stats.byStatus,
    byPayment: stats.byPayment,
    avgOrderValue: summary.avgOrderValue,
    pendingCount: summary.pendingCount,
    paidCount: summary.paidCount,
    shippedCount: summary.shippedCount,
    deliveredCount: summary.deliveredCount,
  }
}

export const useOrdersStore = create<OrderStoreState>((set) => ({
  ...snapshot(),
  activeTab: 'overview',
  statusFilter: 'all',
  paymentFilter: 'all',
  searchTerm: '',
  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setPaymentFilter: (p) => set({ paymentFilter: p }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  reset: () => set({ ...snapshot(), hydrated: false, activeTab: 'overview', statusFilter: 'all', paymentFilter: 'all', searchTerm: '', selectedId: null }),
  hydrate: (s) => { _store = s; set({ ...snapshot() }) },
  select: (id) => set({ selectedId: id }),
  create: (input) => { const o = createOrder(_store, input); set({ ...snapshot(), selectedId: o.id }); return toOrderView(o) },
  confirm: (id) => { const o = confirmOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  process: (id) => { const o = processOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  ship: (id) => { const o = shipOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  deliver: (id) => { const o = deliverOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  cancel: (id) => { const o = cancelOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  refund: (id) => { const o = refundOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  return: (id) => { const o = returnOrder(_store, id); set({ ...snapshot() }); return toOrderView(o) },
  setPayment: (id, p) => { const o = updatePaymentStatus(_store, id, p); set({ ...snapshot() }); return toOrderView(o) },
  setFulfillment: (id, f) => { const o = updateFulfillmentStatus(_store, id, f); set({ ...snapshot() }); return toOrderView(o) },
  appendNote: (id, description, actor) => { const o = addTimelineEvent(_store, id, 'note', description, actor); set({ ...snapshot() }); return toOrderView(o) },
  remove: (id) => { deleteOrder(_store, id); set({ ...snapshot(), selectedId: null }) },
  refresh: () => set({ ...snapshot() }),
}))

export function _resetForTests(): void { _store = createOrdersStore() }
export function _getRawStore(): OrderStore { return _store }
export function getOrderView(id: string): OrderView | undefined { const o = getOrderById(_store, id); return o ? toOrderView(o) : undefined }
