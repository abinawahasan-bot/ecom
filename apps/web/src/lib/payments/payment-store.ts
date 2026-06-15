import { randomUUID } from 'node:crypto'
import { hashPayload } from './payment-helpers'
import type {
  IdempotencyRecord,
  PaymentError,
  PaymentIntent,
  PaymentResult,
  Refund,
  WebhookEvent,
} from './payment-types'

export interface OrderPaymentState {
  orderId: string
  orderNumber: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded'
  totalAmount: number
  totalRefunded: number
  totalCaptured: number
  currency: string
  provider?: 'stripe' | 'midtrans'
  providerIntentId?: string
  latestPaymentIntent?: PaymentIntent
  refunds: Refund[]
  lastError?: PaymentError
  webhookEvents: WebhookEvent[]
  createdAt: string
  updatedAt: string
  paidAt?: string
  cancelledAt?: string
  refundedAt?: string
}

export interface PaymentStore {
  orders: Map<string, OrderPaymentState>
  idempotency: Map<string, IdempotencyRecord<unknown>>
  events: WebhookEvent[]
  processedEventIds: Set<string>
}

export function createPaymentStore(): PaymentStore {
  return {
    orders: new Map(),
    idempotency: new Map(),
    events: [],
    processedEventIds: new Set(),
  }
}

export function getOrCreateOrderPaymentState(
  store: PaymentStore,
  orderId: string,
  orderNumber: string,
  totalAmount: number,
  currency: string,
): OrderPaymentState {
  const existing = store.orders.get(orderId)
  if (existing) return existing
  const now = new Date().toISOString()
  const state: OrderPaymentState = {
    orderId,
    orderNumber,
    status: 'pending',
    totalAmount,
    totalRefunded: 0,
    totalCaptured: 0,
    currency,
    refunds: [],
    webhookEvents: [],
    createdAt: now,
    updatedAt: now,
  }
  store.orders.set(orderId, state)
  return state
}

export function applyIntentToOrder(store: PaymentStore, intent: PaymentIntent): OrderPaymentState {
  const orderId = intent.metadata.orderId
  const orderNumber = intent.metadata.orderNumber
  const state = getOrCreateOrderPaymentState(store, orderId, orderNumber, intent.amount.amount, intent.amount.currency)
  const now = new Date().toISOString()
  const next: OrderPaymentState = {
    ...state,
    provider: intent.provider,
    providerIntentId: intent.providerIntentId,
    latestPaymentIntent: intent,
    status: intent.status === 'succeeded' ? 'paid' : intent.status === 'failed' ? 'failed' : intent.status === 'cancelled' ? 'cancelled' : intent.status === 'refunded' ? 'refunded' : intent.status === 'partially_refunded' ? 'partially_refunded' : state.status,
    totalAmount: intent.amount.amount,
    currency: intent.amount.currency,
    updatedAt: now,
    ...(intent.status === 'succeeded' ? { paidAt: now } : {}),
    ...(intent.status === 'cancelled' ? { cancelledAt: now } : {}),
    ...(intent.status === 'refunded' ? { refundedAt: now } : {}),
    ...(intent.lastError !== undefined ? { lastError: intent.lastError } : {}),
  }
  store.orders.set(orderId, next)
  return next
}

export function applyRefundToOrder(store: PaymentStore, paymentIntentId: string, refund: Refund): OrderPaymentState | null {
  for (const [orderId, state] of store.orders.entries()) {
    if (state.providerIntentId === paymentIntentId) {
      const next: OrderPaymentState = {
        ...state,
        refunds: [...state.refunds, refund],
        totalRefunded: state.totalRefunded + refund.amount.amount,
        status: refund.status === 'succeeded' ? 'refunded' : state.status,
        updatedAt: new Date().toISOString(),
        ...(refund.status === 'succeeded' ? { refundedAt: new Date().toISOString() } : {}),
      }
      store.orders.set(orderId, next)
      return next
    }
  }
  return null
}

export function appendWebhookEvent(store: PaymentStore, event: WebhookEvent): { isDuplicate: boolean; eventId: string } {
  if (store.processedEventIds.has(event.id)) {
    return { isDuplicate: true, eventId: event.id }
  }
  store.processedEventIds.add(event.id)
  const stamped: WebhookEvent = { ...event, processedAt: new Date().toISOString() }
  store.events.push(stamped)
  for (const state of store.orders.values()) {
    if (state.providerIntentId && event.data && typeof event.data === 'object' && 'id' in event.data && (event.data as { id?: string }).id === state.providerIntentId) {
      state.webhookEvents.push(stamped)
    }
  }
  return { isDuplicate: false, eventId: event.id }
}

export function idempotencyCheck<T>(
  store: PaymentStore,
  key: string,
  endpoint: string,
  payload: unknown,
  ttlSeconds: number,
): { isReplay: boolean; cached?: PaymentResult<T> } {
  void ttlSeconds
  const existing = store.idempotency.get(key)
  if (!existing) return { isReplay: false }
  if (existing.expiresAt < new Date().toISOString()) {
    store.idempotency.delete(key)
    return { isReplay: false }
  }
  if (existing.endpoint !== endpoint) {
    return { isReplay: false }
  }
  const incomingHash = hashPayload(typeof payload === 'string' ? payload : JSON.stringify(payload))
  if (existing.payloadHash !== incomingHash) {
    return { isReplay: false }
  }
  return { isReplay: true, cached: existing.result as PaymentResult<T> }
}

export function idempotencyStore<T>(
  store: PaymentStore,
  key: string,
  endpoint: string,
  payload: unknown,
  result: PaymentResult<T>,
  ttlSeconds: number,
): void {
  const payloadHash = hashPayload(typeof payload === 'string' ? payload : JSON.stringify(payload))
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000)
  store.idempotency.set(key, { key, endpoint, payloadHash, result: result as PaymentResult<unknown>, createdAt: now.toISOString(), expiresAt: expiresAt.toISOString() })
  void ttlSeconds
}

export function newIdempotencyKey(): string {
  return `idem_${randomUUID()}`
}
