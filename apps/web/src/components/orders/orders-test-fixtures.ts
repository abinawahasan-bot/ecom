import type { Order, OrderAddress, OrderItem, OrderStore, OrderTimelineEvent } from '@/lib/orders'
import { ORDERS_CONFIG } from '@/lib/orders'

const addr: OrderAddress = { fullName: 'Alice Andersen', line1: '1 Main St', line2: 'Apt 2', city: 'Copenhagen', postalCode: '1100', country: 'DK' }

function buildItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return { id: 'i1', sku: 'SKU-001', name: 'Meridian Wool Sweater', quantity: 1, unitPrice: 180, totalPrice: 180, reason: 'purchase', ...overrides }
}

function buildEvent(overrides: Partial<OrderTimelineEvent> = {}): OrderTimelineEvent {
  return { id: 't1', kind: 'created', description: 'Order placed', actor: 'customer', occurredAt: '2025-01-01T10:00:00.000Z', ...overrides }
}

export function buildOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1', orderNumber: 'ORD-000001', customerEmail: 'alice@example.com', customerName: 'Alice Andersen',
    status: 'pending', paymentStatus: 'unpaid', fulfillmentStatus: 'unfulfilled',
    currency: 'USD', subtotal: 180, shipping: 0, tax: 0, discount: 0, total: 180,
    items: [buildItem()], timeline: [buildEvent()], shippingAddress: addr, billingAddress: addr,
    tags: ['online'], createdAt: '2025-01-01T10:00:00.000Z', updatedAt: '2025-01-01T10:00:00.000Z',
    ...overrides,
  }
}

export function buildOrderSeed(): Order[] {
  return [
    buildOrder({ id: 'o1', orderNumber: 'ORD-000001', status: 'pending', paymentStatus: 'unpaid', total: 180, subtotal: 180 }),
    buildOrder({ id: 'o2', orderNumber: 'ORD-000002', status: 'processing', paymentStatus: 'paid', total: 320, subtotal: 300, shipping: 20 }),
    buildOrder({ id: 'o3', orderNumber: 'ORD-000003', status: 'shipped', paymentStatus: 'paid', total: 240, subtotal: 220, tax: 20 }),
    buildOrder({ id: 'o4', orderNumber: 'ORD-000004', status: 'delivered', paymentStatus: 'paid', total: 95, subtotal: 95 }),
    buildOrder({ id: 'o5', orderNumber: 'ORD-000005', status: 'cancelled', paymentStatus: 'unpaid', total: 50, subtotal: 50 }),
    buildOrder({ id: 'o6', orderNumber: 'ORD-000006', status: 'refunded', paymentStatus: 'refunded', total: 150, subtotal: 150 }),
    buildOrder({ id: 'o7', orderNumber: 'ORD-000007', status: 'returned', paymentStatus: 'refunded', total: 200, subtotal: 200 }),
    buildOrder({ id: 'o8', orderNumber: 'ORD-000008', status: 'confirmed', paymentStatus: 'paid', total: 410, subtotal: 380, shipping: 10, tax: 20 }),
  ]
}

export function buildOrderStore(overrides: Partial<OrderStore> = {}): OrderStore {
  return { orders: new Map(), sequence: 0, auditLog: [], ...overrides }
}

export const ORDERS_UI_CONFIG = {
  statuses: ORDERS_CONFIG.statuses,
  paymentStatuses: ORDERS_CONFIG.paymentStatuses,
  fulfillmentStatuses: ORDERS_CONFIG.fulfillmentStatuses,
  timelineKinds: ORDERS_CONFIG.timelineKinds,
}
