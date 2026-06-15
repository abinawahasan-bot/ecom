import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  appendWebhookEvent,
  applyIntentToOrder,
  applyRefundToOrder,
  createPaymentStore,
  getOrCreateOrderPaymentState,
  idempotencyCheck,
  idempotencyStore,
  newIdempotencyKey,
} from './payment-store'
import type { Refund, WebhookEvent } from './payment-types'

describe('createPaymentStore', () => {
  it('creates a fresh store', () => {
    const store = createPaymentStore()
    expect(store.orders.size).toBe(0)
    expect(store.idempotency.size).toBe(0)
    expect(store.events.length).toBe(0)
  })
})

describe('getOrCreateOrderPaymentState', () => {
  it('returns the same instance for repeated calls', () => {
    const store = createPaymentStore()
    const a = getOrCreateOrderPaymentState(store, 'ord_1', 'ORD-001', 100, 'USD')
    const b = getOrCreateOrderPaymentState(store, 'ord_1', 'ORD-001', 200, 'EUR')
    expect(a).toBe(b)
  })
  it('creates a new state for new order', () => {
    const store = createPaymentStore()
    const a = getOrCreateOrderPaymentState(store, 'ord_1', 'ORD-001', 100, 'USD')
    const b = getOrCreateOrderPaymentState(store, 'ord_2', 'ORD-002', 200, 'USD')
    expect(a).not.toBe(b)
  })
})

describe('applyIntentToOrder', () => {
  let store: ReturnType<typeof createPaymentStore>

  beforeEach(() => {
    store = createPaymentStore()
  })

  it('marks intent as paid on succeeded', () => {
    const state = applyIntentToOrder(store, {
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
    })
    expect(state.status).toBe('paid')
    expect(state.paidAt).toBeDefined()
  })

  it('marks intent as failed on failed', () => {
    const state = applyIntentToOrder(store, {
      id: 'pi_2',
      provider: 'stripe',
      providerIntentId: 'pi_2',
      status: 'failed',
      amount: { amount: 1000, currency: 'USD' },
      captureMethod: 'automatic',
      confirmationMethod: 'automatic',
      customer: { email: 'a@b.com' },
      metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastError: { code: 'card_declined', message: 'Declined', type: 'card_error', retriable: false },
    })
    expect(state.status).toBe('failed')
    expect(state.lastError).toBeDefined()
  })

  it('marks intent as refunded on refund status', () => {
    const state = applyIntentToOrder(store, {
      id: 'pi_3',
      provider: 'stripe',
      providerIntentId: 'pi_3',
      status: 'refunded',
      amount: { amount: 1000, currency: 'USD' },
      captureMethod: 'automatic',
      confirmationMethod: 'automatic',
      customer: { email: 'a@b.com' },
      metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    expect(state.status).toBe('refunded')
  })
})

describe('applyRefundToOrder', () => {
  it('adds refund to order state', () => {
    const store = createPaymentStore()
    applyIntentToOrder(store, {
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
    })
    const refund: Refund = {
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
    const result = applyRefundToOrder(store, 'pi_1', refund)
    expect(result).not.toBeNull()
    expect(result?.refunds.length).toBe(1)
    expect(result?.totalRefunded).toBe(500)
  })

  it('returns null for unknown payment intent', () => {
    const store = createPaymentStore()
    const result = applyRefundToOrder(store, 'unknown', {
      id: 're_1',
      provider: 'stripe',
      providerRefundId: 're_1',
      paymentIntentId: 'unknown',
      amount: { amount: 500, currency: 'USD' },
      reason: 'requested_by_customer',
      status: 'succeeded',
      metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    expect(result).toBeNull()
  })
})

describe('appendWebhookEvent', () => {
  it('appends event on first call', () => {
    const store = createPaymentStore()
    const event: WebhookEvent = {
      id: 'evt_1',
      provider: 'stripe',
      type: 'payment_intent.succeeded',
      created: 1700000000,
      data: {},
      livemode: false,
      pendingWebhooks: 1,
      signatureVerified: true,
      receivedAt: new Date().toISOString(),
    }
    const result = appendWebhookEvent(store, event)
    expect(result.isDuplicate).toBe(false)
    expect(store.events.length).toBe(1)
  })
  it('returns duplicate on second call', () => {
    const store = createPaymentStore()
    const event: WebhookEvent = {
      id: 'evt_1',
      provider: 'stripe',
      type: 'payment_intent.succeeded',
      created: 1700000000,
      data: {},
      livemode: false,
      pendingWebhooks: 1,
      signatureVerified: true,
      receivedAt: new Date().toISOString(),
    }
    appendWebhookEvent(store, event)
    const result = appendWebhookEvent(store, event)
    expect(result.isDuplicate).toBe(true)
  })
})

describe('idempotencyCheck / idempotencyStore', () => {
  it('returns replay on second call with same payload', () => {
    const store = createPaymentStore()
    const key = newIdempotencyKey()
    const result = { ok: true, data: { id: 'pi_1' } as never }
    idempotencyStore(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, result, 60)
    const replay = idempotencyCheck(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, 60)
    expect(replay.isReplay).toBe(true)
  })
  it('does not return replay for different payload', () => {
    const store = createPaymentStore()
    const key = newIdempotencyKey()
    idempotencyStore(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, { ok: true }, 60)
    const replay = idempotencyCheck(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_2' }, 60)
    expect(replay.isReplay).toBe(false)
  })
  it('does not return replay after expiry', () => {
    const store = createPaymentStore()
    const key = newIdempotencyKey()
    idempotencyStore(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, { ok: true }, 0)
    const past = new Date(Date.now() + 1000).toISOString()
    vi.useFakeTimers()
    vi.advanceTimersByTime(2000)
    vi.useRealTimers()
    const replay = idempotencyCheck(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, 60)
    expect(replay.isReplay).toBe(false)
    void past
  })
  it('does not return replay for different endpoint', () => {
    const store = createPaymentStore()
    const key = newIdempotencyKey()
    idempotencyStore(store, key, 'POST:/v1/payments/intents', { orderId: 'ord_1' }, { ok: true }, 60)
    const replay = idempotencyCheck(store, key, 'POST:/v1/payments/refunds', { orderId: 'ord_1' }, 60)
    expect(replay.isReplay).toBe(false)
  })
})
