import type { OrderFulfillmentStatus, OrderItemReason, OrderPaymentStatus, OrderStatus, OrderTimelineKind } from './orders-types'

export const ORDERS_CONFIG = {
  statuses: ['cart', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'returned'] as OrderStatus[],
  paymentStatuses: ['unpaid', 'authorized', 'paid', 'partially_refunded', 'refunded', 'failed'] as OrderPaymentStatus[],
  fulfillmentStatuses: ['unfulfilled', 'partially_fulfilled', 'fulfilled', 'returned'] as OrderFulfillmentStatus[],
  itemReasons: ['purchase', 'gift', 'replacement', 'sample', 'subscription'] as OrderItemReason[],
  timelineKinds: ['created', 'confirmed', 'payment_captured', 'fulfilled', 'shipped', 'delivered', 'cancelled', 'refunded', 'note', 'return_requested', 'return_approved', 'return_received'] as OrderTimelineKind[],
  maxItemsPerOrder: 100,
  maxNotesLength: 2000,
  maxTagsPerOrder: 20,
  maxTimelineEvents: 200,
  maxQuantityPerItem: 1000,
  isValidStatus(s: string): s is OrderStatus { return (ORDERS_CONFIG.statuses as string[]).includes(s) },
  isValidPaymentStatus(s: string): s is OrderPaymentStatus { return (ORDERS_CONFIG.paymentStatuses as string[]).includes(s) },
  isValidFulfillmentStatus(s: string): s is OrderFulfillmentStatus { return (ORDERS_CONFIG.fulfillmentStatuses as string[]).includes(s) },
  isValidItemReason(r: string): r is OrderItemReason { return (ORDERS_CONFIG.itemReasons as string[]).includes(r) },
  isValidTimelineKind(k: string): k is OrderTimelineKind { return (ORDERS_CONFIG.timelineKinds as string[]).includes(k) },
}
