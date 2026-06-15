import { describe, it, expect } from 'vitest'
import { eventFromIntent, eventFromRefund, eventFromWebhook } from './payment-events'
import { createPaymentStore, applyIntentToOrder } from './payment-store'
import type { PaymentIntent, Refund, WebhookEvent } from './payment-types'

const baseIntent: PaymentIntent = {
  id: 'pi_1',
  provider: 'stripe',
  providerIntentId: 'pi_1',
  status: 'succeeded',
  amount: { amount: 1000, currency: 'USD' },
  captureMethod: 'automatic',
  confirmationMethod: 'automatic',
  customer: { email: 'a@b.com' },
  metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe('eventFromIntent', () => {
  it('emits payment.succeeded for succeeded intent', () => {
    const event = eventFromIntent(baseIntent)
    expect(event?.type).toBe('payment.succeeded')
  })
  it('emits payment.failed for failed intent', () => {
    const event = eventFromIntent({ ...baseIntent, status: 'failed', lastError: { code: 'card_declined', message: 'Decline', type: 'card_error', retriable: false } })
    expect(event?.type).toBe('payment.failed')
  })
  it('emits payment.cancelled for cancelled intent', () => {
    const event = eventFromIntent({ ...baseIntent, status: 'cancelled' })
    expect(event?.type).toBe('payment.cancelled')
  })
  it('emits payment.processing for processing intent', () => {
    const event = eventFromIntent({ ...baseIntent, status: 'processing' })
    expect(event?.type).toBe('payment.processing')
  })
  it('returns null for non-event status', () => {
    const event = eventFromIntent({ ...baseIntent, status: 'requires_payment_method' })
    expect(event).toBeNull()
  })
})

describe('eventFromRefund', () => {
  const baseRefund: Refund = {
    id: 're_1',
    provider: 'stripe',
    providerRefundId: 're_1',
    paymentIntentId: 'pi_1',
    amount: { amount: 500, currency: 'USD' },
    reason: 'requested_by_customer',
    status: 'succeeded',
    metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  it('emits payment.refunded for succeeded refund', () => {
    const event = eventFromRefund(baseRefund, 'ord_1')
    expect(event.type).toBe('payment.refunded')
  })
  it('emits payment.refund_failed for failed refund', () => {
    const event = eventFromRefund({ ...baseRefund, status: 'failed', failureReason: 'insufficient' }, 'ord_1')
    expect(event.type).toBe('payment.refund_failed')
  })
})

describe('eventFromWebhook — Stripe', () => {
  function webhook(eventType: string, data: unknown): WebhookEvent {
    return {
      id: 'evt_1',
      provider: 'stripe',
      type: eventType,
      created: 1700000000,
      data,
      livemode: false,
      pendingWebhooks: 1,
      signatureVerified: true,
      receivedAt: new Date().toISOString(),
    }
  }
  it('maps payment_intent.succeeded', () => {
    const event = eventFromWebhook(webhook('payment_intent.succeeded', { id: 'pi_1' }), null)
    expect(event).toBeNull()
  })
  it('maps with order state', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' } })
    const state = store.orders.get('ord_1')!
    const event = eventFromWebhook(webhook('payment_intent.succeeded', { id: 'pi_1' }), state)
    expect(event?.type).toBe('payment.succeeded')
  })
  it('returns null for unknown type', () => {
    const event = eventFromWebhook(webhook('customer.created', {}), null)
    expect(event).toBeNull()
  })
})

describe('eventFromWebhook — Midtrans', () => {
  function midtransWebhook(t: string, data: unknown): WebhookEvent {
    return {
      id: 'midtrans_1',
      provider: 'midtrans',
      type: `midtrans.${t}`,
      created: 1700000000,
      data,
      livemode: false,
      pendingWebhooks: 1,
      signatureVerified: true,
      receivedAt: new Date().toISOString(),
    }
  }
  it('maps settlement to payment.succeeded', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, provider: 'midtrans', amount: { amount: 100000, currency: 'IDR' }, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' } })
    const state = store.orders.get('ord_1')!
    const event = eventFromWebhook(midtransWebhook('settlement', { order_id: 'ord_1' }), state)
    expect(event?.type).toBe('payment.succeeded')
  })
  it('maps expire to payment.failed', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, provider: 'midtrans', metadata: { orderId: 'ord_2', orderNumber: 'ORD-002' } })
    const state = store.orders.get('ord_2')!
    const event = eventFromWebhook(midtransWebhook('expire', { order_id: 'ord_2' }), state)
    expect(event?.type).toBe('payment.failed')
  })
  it('maps cancel to payment.cancelled', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, provider: 'midtrans', metadata: { orderId: 'ord_3', orderNumber: 'ORD-003' } })
    const state = store.orders.get('ord_3')!
    const event = eventFromWebhook(midtransWebhook('cancel', { order_id: 'ord_3' }), state)
    expect(event?.type).toBe('payment.cancelled')
  })
  it('maps pending to payment.processing', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, provider: 'midtrans', metadata: { orderId: 'ord_4', orderNumber: 'ORD-004' } })
    const state = store.orders.get('ord_4')!
    const event = eventFromWebhook(midtransWebhook('pending', { order_id: 'ord_4' }), state)
    expect(event?.type).toBe('payment.processing')
  })
  it('maps refund to payment.refunded', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, { ...baseIntent, provider: 'midtrans', metadata: { orderId: 'ord_5', orderNumber: 'ORD-005' } })
    const state = store.orders.get('ord_5')!
    const event = eventFromWebhook(midtransWebhook('refund', { order_id: 'ord_5' }), state)
    expect(event?.type).toBe('payment.refunded')
  })
})
