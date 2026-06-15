import type { Order, OrderFulfillmentStatus, OrderItem, OrderPaymentStatus, OrderStatus, OrderStore, OrderTimelineEvent } from '@/lib/orders'
import { formatCurrency, formatDate, formatDateTime, formatFulfillmentStatus, formatPaymentStatus, formatStatus } from '@/lib/orders'

export type { Order, OrderFulfillmentStatus, OrderItem, OrderPaymentStatus, OrderStatus, OrderStore, OrderTimelineEvent }

export interface OrderItemView extends OrderItem {
  reasonLabel: string
  formattedUnitPrice: string
  formattedTotalPrice: string
}

export function toOrderItemView(i: OrderItem): OrderItemView {
  return {
    ...i,
    reasonLabel: i.reason.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    formattedUnitPrice: formatCurrency(i.unitPrice),
    formattedTotalPrice: formatCurrency(i.totalPrice),
  }
}

export interface OrderTimelineEventView extends OrderTimelineEvent {
  kindLabel: string
  formattedAt: string
}

export function toTimelineEventView(t: OrderTimelineEvent): OrderTimelineEventView {
  return { ...t, kindLabel: t.kind.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()), formattedAt: formatDateTime(t.occurredAt) }
}

export interface OrderView extends Order {
  statusLabel: string
  paymentStatusLabel: string
  fulfillmentStatusLabel: string
  formattedTotal: string
  formattedSubtotal: string
  formattedShipping: string
  formattedTax: string
  formattedDiscount: string
  statusTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  paymentTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  fulfillmentTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  itemCount: number
  formattedDate: string
  itemViews: OrderItemView[]
  timelineViews: OrderTimelineEventView[]
}

const statusToneMap: Record<OrderStatus, OrderView['statusTone']> = {
  cart: 'neutral', pending: 'warning', confirmed: 'info', processing: 'info',
  shipped: 'info', delivered: 'success', cancelled: 'danger', refunded: 'neutral', returned: 'warning',
}
const paymentToneMap: Record<OrderPaymentStatus, OrderView['paymentTone']> = {
  unpaid: 'warning', authorized: 'info', paid: 'success', partially_refunded: 'info', refunded: 'neutral', failed: 'danger',
}
const fulfillmentToneMap: Record<OrderFulfillmentStatus, OrderView['fulfillmentTone']> = {
  unfulfilled: 'warning', partially_fulfilled: 'info', fulfilled: 'success', returned: 'danger',
}

export function toOrderView(o: Order): OrderView {
  return {
    ...o,
    items: [...o.items],
    timeline: [...o.timeline],
    tags: [...o.tags],
    statusLabel: formatStatus(o.status),
    paymentStatusLabel: formatPaymentStatus(o.paymentStatus),
    fulfillmentStatusLabel: formatFulfillmentStatus(o.fulfillmentStatus),
    formattedTotal: formatCurrency(o.total),
    formattedSubtotal: formatCurrency(o.subtotal),
    formattedShipping: formatCurrency(o.shipping),
    formattedTax: formatCurrency(o.tax),
    formattedDiscount: formatCurrency(o.discount),
    statusTone: statusToneMap[o.status],
    paymentTone: paymentToneMap[o.paymentStatus],
    fulfillmentTone: fulfillmentToneMap[o.fulfillmentStatus],
    itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    formattedDate: formatDate(o.createdAt),
    itemViews: o.items.map(toOrderItemView),
    timelineViews: o.timeline.map(toTimelineEventView),
  }
}

export interface OrderSummary {
  totalOrders: number
  totalRevenue: number
  formattedRevenue: string
  pendingCount: number
  paidCount: number
  shippedCount: number
  deliveredCount: number
  cancelledCount: number
  refundedCount: number
  returnedCount: number
  avgOrderValue: number
  formattedAov: string
  summary: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
}

export function buildOrderSummary(stats: { totalOrders: number; totalRevenue: number; byStatus: Record<string, number>; byPayment: Record<string, number> }): OrderSummary {
  const avg = stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0
  const tone: OrderSummary['tone'] = stats.totalRevenue > 0 ? 'success' : stats.totalOrders > 0 ? 'info' : 'neutral'
  return {
    totalOrders: stats.totalOrders,
    totalRevenue: stats.totalRevenue,
    formattedRevenue: formatCurrency(stats.totalRevenue),
    pendingCount: stats.byStatus['pending'] ?? 0,
    paidCount: stats.byPayment['paid'] ?? 0,
    shippedCount: stats.byStatus['shipped'] ?? 0,
    deliveredCount: stats.byStatus['delivered'] ?? 0,
    cancelledCount: stats.byStatus['cancelled'] ?? 0,
    refundedCount: stats.byStatus['refunded'] ?? 0,
    returnedCount: stats.byStatus['returned'] ?? 0,
    avgOrderValue: avg,
    formattedAov: formatCurrency(avg),
    summary: `${formatCurrency(stats.totalRevenue)} revenue · ${stats.totalOrders} orders · AOV ${formatCurrency(avg)}`,
    tone,
  }
}

export function buildOrderActions(o: OrderView): Array<{ key: string; label: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }> {
  const actions: Array<{ key: string; label: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }> = []
  if (o.status === 'pending') {
    actions.push({ key: 'confirm', label: 'Confirm', tone: 'info' })
    actions.push({ key: 'cancel', label: 'Cancel', tone: 'danger' })
  } else if (o.status === 'confirmed') {
    actions.push({ key: 'process', label: 'Process', tone: 'info' })
    actions.push({ key: 'cancel', label: 'Cancel', tone: 'danger' })
  } else if (o.status === 'processing') {
    actions.push({ key: 'ship', label: 'Ship', tone: 'info' })
    actions.push({ key: 'refund', label: 'Refund', tone: 'danger' })
  } else if (o.status === 'shipped') {
    actions.push({ key: 'deliver', label: 'Mark Delivered', tone: 'success' })
  } else if (o.status === 'delivered') {
    actions.push({ key: 'return', label: 'Mark Returned', tone: 'warning' })
  } else if (o.status === 'returned') {
    actions.push({ key: 'refund', label: 'Refund', tone: 'danger' })
  }
  return actions
}

export { formatCurrency, formatDate, formatDateTime, formatStatus, formatPaymentStatus, formatFulfillmentStatus }
