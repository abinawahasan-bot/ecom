import { ORDERS_CONFIG } from './orders-config'
import { ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError } from './orders-errors'
import { isValidFulfillmentStatus, isValidItemReason, isValidPaymentStatus, isValidStatus, isValidTimelineKind, nowIso } from './orders-helpers'
import { appendAudit, getOrderById, listAllOrders, nextSequence } from './orders-store'
import type { Order, OrderAddress, OrderItem, OrderStore, OrderTimelineEvent } from './orders-types'

const allowedStatusTransitions: Record<string, string[]> = {
  cart: ['pending', 'cancelled'],
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled', 'refunded'],
  processing: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned', 'refunded'],
  cancelled: [],
  refunded: [],
  returned: ['refunded'],
}

function validateItem(item: OrderItem, index: number): void {
  if (!item.sku) throw new ValidationError(`Item ${index}: sku required`, 'items')
  if (!item.name) throw new ValidationError(`Item ${index}: name required`, 'items')
  if (item.quantity < 1) throw new ValidationError(`Item ${index}: quantity must be >= 1`, 'items')
  if (item.quantity > ORDERS_CONFIG.maxQuantityPerItem) throw new ValidationError(`Item ${index}: quantity too large`, 'items')
  if (item.unitPrice < 0) throw new ValidationError(`Item ${index}: unit price must be non-negative`, 'items')
  if (item.totalPrice < 0) throw new ValidationError(`Item ${index}: total price must be non-negative`, 'items')
  if (!isValidItemReason(item.reason)) throw new ValidationError(`Item ${index}: invalid reason`, 'items')
}

function validateAddress(a: OrderAddress, prefix: string): void {
  if (!a.fullName) throw new ValidationError(`${prefix}: fullName required`, prefix)
  if (!a.line1) throw new ValidationError(`${prefix}: line1 required`, prefix)
  if (!a.city) throw new ValidationError(`${prefix}: city required`, prefix)
  if (!a.postalCode) throw new ValidationError(`${prefix}: postalCode required`, prefix)
  if (!a.country) throw new ValidationError(`${prefix}: country required`, prefix)
}

export function createOrder(store: OrderStore, input: { customerEmail: string; customerName: string; currency?: string; items: OrderItem[]; shippingAddress: OrderAddress; billingAddress?: OrderAddress; notes?: string; tags?: string[] }): Order {
  if (!input.customerEmail) throw new ValidationError('Customer email required', 'customerEmail')
  if (!input.customerName) throw new ValidationError('Customer name required', 'customerName')
  if (input.items.length === 0) throw new ValidationError('At least one item required', 'items')
  if (input.items.length > ORDERS_CONFIG.maxItemsPerOrder) throw new ValidationError('Too many items', 'items')
  input.items.forEach(validateItem)
  validateAddress(input.shippingAddress, 'shippingAddress')
  const billing = input.billingAddress ?? input.shippingAddress
  validateAddress(billing, 'billingAddress')
  if (input.notes !== undefined && input.notes.length > ORDERS_CONFIG.maxNotesLength) throw new ValidationError('Notes too long', 'notes')
  const tags = input.tags ?? []
  if (tags.length > ORDERS_CONFIG.maxTagsPerOrder) throw new ValidationError('Too many tags', 'tags')
  const subtotal = input.items.reduce((s, i) => s + i.totalPrice, 0)
  const shipping = 0
  const tax = 0
  const discount = 0
  const total = subtotal + shipping + tax - discount
  const seq = nextSequence(store)
  const order: Order = {
    id: `ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    orderNumber: `ORD-${seq.toString().padStart(6, '0')}`,
    customerEmail: input.customerEmail.toLowerCase(),
    customerName: input.customerName,
    status: 'pending',
    paymentStatus: 'unpaid',
    fulfillmentStatus: 'unfulfilled',
    currency: input.currency ?? 'USD',
    subtotal, shipping, tax, discount, total,
    items: input.items.map((i) => ({ ...i })),
    timeline: [{ id: `tl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, kind: 'created', description: `Order created with ${input.items.length} item${input.items.length === 1 ? '' : 's'}`, actor: 'system', occurredAt: nowIso() }],
    shippingAddress: { ...input.shippingAddress },
    billingAddress: { ...billing },
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    tags,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.orders.set(order.id, order)
  appendAudit(store, 'orders.order_created', { id: order.id, orderNumber: order.orderNumber, total: order.total })
  return order
}

function transitionStatus(store: OrderStore, id: string, to: Order['status'], actor: string): Order {
  const existing = getOrderById(store, id)
  if (!existing) throw new NotFoundError('Order', id)
  if (!isValidStatus(to)) throw new ValidationError('Invalid status', 'status')
  if (!allowedStatusTransitions[existing.status]?.includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const updates: Partial<Order> = { status: to, updatedAt: nowIso() }
  if (to === 'confirmed') updates.confirmedAt = nowIso()
  if (to === 'shipped') updates.shippedAt = nowIso()
  if (to === 'delivered') updates.deliveredAt = nowIso()
  if (to === 'cancelled') updates.cancelledAt = nowIso()
  if (to === 'refunded') updates.refundedAt = nowIso()
  const updated: Order = { ...existing, ...updates, timeline: [...existing.timeline, { id: `tl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, kind: to === 'shipped' ? 'shipped' : to === 'delivered' ? 'delivered' : to === 'cancelled' ? 'cancelled' : to === 'refunded' ? 'refunded' : 'confirmed', description: `Order ${to}`, actor, occurredAt: nowIso() }] }
  if (updated.timeline.length > ORDERS_CONFIG.maxTimelineEvents) updated.timeline = updated.timeline.slice(-ORDERS_CONFIG.maxTimelineEvents)
  store.orders.set(id, updated)
  appendAudit(store, `orders.status_${to}`, { id, orderNumber: existing.orderNumber, to })
  return updated
}

export function confirmOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'confirmed', actor) }
export function processOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'processing', actor) }
export function shipOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'shipped', actor) }
export function deliverOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'delivered', actor) }
export function cancelOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'cancelled', actor) }
export function refundOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'refunded', actor) }
export function returnOrder(store: OrderStore, id: string, actor: string = 'admin') { return transitionStatus(store, id, 'returned', actor) }

export function updatePaymentStatus(store: OrderStore, id: string, paymentStatus: Order['paymentStatus']): Order {
  const existing = getOrderById(store, id)
  if (!existing) throw new NotFoundError('Order', id)
  if (!isValidPaymentStatus(paymentStatus)) throw new ValidationError('Invalid payment status', 'paymentStatus')
  if (existing.status === 'cancelled' || existing.status === 'refunded') throw new ValidationError('Cannot update payment on closed order', 'paymentStatus')
  const updated: Order = { ...existing, paymentStatus, updatedAt: nowIso() }
  store.orders.set(id, updated)
  appendAudit(store, 'orders.payment_updated', { id, paymentStatus })
  return updated
}

export function updateFulfillmentStatus(store: OrderStore, id: string, fulfillmentStatus: Order['fulfillmentStatus']): Order {
  const existing = getOrderById(store, id)
  if (!existing) throw new NotFoundError('Order', id)
  if (!isValidFulfillmentStatus(fulfillmentStatus)) throw new ValidationError('Invalid fulfillment status', 'fulfillmentStatus')
  const updated: Order = { ...existing, fulfillmentStatus, updatedAt: nowIso() }
  store.orders.set(id, updated)
  appendAudit(store, 'orders.fulfillment_updated', { id, fulfillmentStatus })
  return updated
}

export function addTimelineEvent(store: OrderStore, id: string, kind: OrderTimelineEvent['kind'], description: string, actor: string): Order {
  const existing = getOrderById(store, id)
  if (!existing) throw new NotFoundError('Order', id)
  if (!description) throw new ValidationError('Description required', 'description')
  if (!isValidTimelineKind(kind)) throw new ValidationError('Invalid kind', 'kind')
  const event: OrderTimelineEvent = { id: `tl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, kind, description, actor, occurredAt: nowIso() }
  const updated: Order = { ...existing, timeline: [...existing.timeline, event].slice(-ORDERS_CONFIG.maxTimelineEvents), updatedAt: nowIso() }
  store.orders.set(id, updated)
  return updated
}

export function deleteOrder(store: OrderStore, id: string): void {
  const existing = getOrderById(store, id)
  if (!existing) throw new NotFoundError('Order', id)
  if (existing.status !== 'cancelled' && existing.status !== 'refunded') throw new ConflictError('Only cancelled or refunded orders can be deleted', 'status')
  store.orders.delete(id)
  appendAudit(store, 'orders.order_deleted', { id, orderNumber: existing.orderNumber })
}

export function getOrderStats(store: OrderStore) {
  const orders = listAllOrders(store)
  const totalRevenue = orders.filter((o) => o.paymentStatus === 'paid' || o.paymentStatus === 'partially_refunded').reduce((s, o) => s + o.total, 0)
  const byStatus = ORDERS_CONFIG.statuses.reduce<Record<string, number>>((acc, s) => { acc[s] = orders.filter((o) => o.status === s).length; return acc }, {})
  const byPayment = ORDERS_CONFIG.paymentStatuses.reduce<Record<string, number>>((acc, s) => { acc[s] = orders.filter((o) => o.paymentStatus === s).length; return acc }, {})
  return {
    totalOrders: orders.length,
    totalRevenue,
    averageOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
    byStatus,
    byPayment,
  }
}

export { listAllOrders, getOrderById, listOrdersByStatus, listOrdersByCustomer, listOrdersByPaymentStatus, nextSequence } from './orders-store'
