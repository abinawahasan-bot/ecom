import { describe, it, expect, beforeEach } from 'vitest'
import { StripePaymentService, simulateStripeWebhook } from './stripe-service'
import type { ProviderServiceConfig } from './payment-types'
import { createHmac } from 'node:crypto'

const STRIPE_CONFIG: ProviderServiceConfig = {
  provider: 'stripe',
  apiKey: 'sk_test',
  webhookSecret: 'whsec_test',
  environment: 'sandbox',
  apiBaseUrl: 'https://api.stripe.com/v1',
  defaultCurrency: 'USD',
  timeoutMs: 30_000,
}

describe('StripePaymentService', () => {
  let service: StripePaymentService

  beforeEach(() => {
    service = new StripePaymentService(undefined, STRIPE_CONFIG)
  })

  describe('createPaymentIntent — success path', () => {
    it('creates a payment intent and stores it', async () => {
      const result = await service.createPaymentIntent({
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(true)
      expect(result.data?.provider).toBe('stripe')
      expect(result.data?.status).toBe('requires_payment_method')
      expect(result.data?.clientSecret).toBeDefined()
      expect(result.data?.metadata.orderId).toBe('ord_1')
    })
    it('rejects zero amount', async () => {
      const result = await service.createPaymentIntent({
        orderId: 'ord_zero',
        orderNumber: 'ORD-Z',
        amount: { amount: 0, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('invalid_amount')
    })
    it('rejects configured failure scenario', async () => {
      service.setFailureScenario('ord_fail', { type: 'card_declined', message: 'Your card was declined' })
      const result = await service.createPaymentIntent({
        orderId: 'ord_fail',
        orderNumber: 'ORD-F',
        amount: { amount: 500, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('card_declined')
    })
  })

  describe('confirmPaymentIntent — success', () => {
    it('confirms and marks succeeded', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_2',
        orderNumber: 'ORD-002',
        amount: { amount: 2000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.confirmPaymentIntent(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('succeeded')
    })
  })

  describe('confirmPaymentIntent — failure', () => {
    it('returns failed status on simulated failure', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_3',
        orderNumber: 'ORD-003',
        amount: { amount: 3000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'failed' })
      expect(result.ok).toBe(false)
      expect(result.data?.status).toBe('failed')
      expect(result.data?.lastError).toBeDefined()
    })
  })

  describe('refund flow', () => {
    it('creates a refund and marks intent refunded', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_4',
        orderNumber: 'ORD-004',
        amount: { amount: 5000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('succeeded')
      const intent = await service.retrievePaymentIntent(created.data!.id)
      expect(intent.data?.status).toBe('refunded')
    })
    it('handles partial refunds', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_5',
        orderNumber: 'ORD-005',
        amount: { amount: 10000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        amount: { amount: 4000, currency: 'USD' },
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(true)
      const intent = await service.retrievePaymentIntent(created.data!.id)
      expect(intent.data?.status).toBe('partially_refunded')
    })
    it('rejects refund of non-succeeded intent', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_6',
        orderNumber: 'ORD-006',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('invalid_state')
    })
    it('rejects refund of zero amount', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_7',
        orderNumber: 'ORD-007',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        amount: { amount: 0, currency: 'USD' },
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('invalid_amount')
    })
  })

  describe('cancelPaymentIntent', () => {
    it('cancels a pending intent', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_8',
        orderNumber: 'ORD-008',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.cancelPaymentIntent(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('cancelled')
    })
    it('rejects cancel of succeeded intent', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_9',
        orderNumber: 'ORD-009',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      const result = await service.cancelPaymentIntent(created.data!.id)
      expect(result.ok).toBe(false)
    })
    it('returns error for missing intent', async () => {
      const result = await service.cancelPaymentIntent('pi_missing')
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('resource_missing')
    })
  })

  describe('retrievePaymentIntent', () => {
    it('returns the intent', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_10',
        orderNumber: 'ORD-010',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.retrievePaymentIntent(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.id).toBe(created.data!.id)
    })
    it('returns error for missing intent', async () => {
      const result = await service.retrievePaymentIntent('pi_missing')
      expect(result.ok).toBe(false)
    })
  })

  describe('listRefunds', () => {
    it('returns refunds for an intent', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_11',
        orderNumber: 'ORD-011',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      await service.createRefund({ paymentIntentId: created.data!.id, reason: 'requested_by_customer' })
      const result = await service.listRefunds(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.length).toBe(1)
    })
  })

  describe('webhook signature verification', () => {
    it('verifies valid signature', () => {
      const payload = { id: 'evt_1', type: 'payment_intent.succeeded', data: { object: { id: 'pi_1' } }, request: { id: 'req_1' } }
      const { payload: body, signature } = simulateStripeWebhook(payload, STRIPE_CONFIG.webhookSecret!)
      const result = service.verifyWebhook(body, signature)
      expect(result.ok).toBe(true)
      expect(result.data?.type).toBe('payment_intent.succeeded')
    })
    it('rejects invalid signature', () => {
      const result = service.verifyWebhook('{}', 't=1,v1=bad')
      expect(result.ok).toBe(false)
    })
    it('rejects empty body', () => {
      const result = service.verifyWebhook('not json', 't=1,v1=abc')
      expect(result.ok).toBe(false)
    })
  })

  describe('constructEventFromPayload', () => {
    it('parses and verifies a real event', async () => {
      const payload = { id: 'evt_2', type: 'payment_intent.succeeded', api_version: '2024-06-20', created: 1700000000, data: { object: {} }, livemode: false, pending_webhooks: 1, request: { id: 'req_1' }, object: 'event' }
      const { payload: body, signature } = simulateStripeWebhook(payload, STRIPE_CONFIG.webhookSecret!)
      const result = await service.constructEventFromPayload(body, signature)
      expect(result.ok).toBe(true)
      expect(result.data?.id).toBe('evt_2')
    })
    it('returns auth error on bad signature', async () => {
      const result = await service.constructEventFromPayload('{}', 't=1,v1=bad')
      expect(result.ok).toBe(false)
      expect(result.error?.type).toBe('authentication_error')
    })
  })

  describe('retrieveRefund', () => {
    it('returns the refund', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord_12',
        orderNumber: 'ORD-012',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id)
      const refund = await service.createRefund({ paymentIntentId: created.data!.id, reason: 'requested_by_customer' })
      const result = await service.retrieveRefund(refund.data!.id)
      expect(result.ok).toBe(true)
    })
    it('returns error for missing refund', async () => {
      const result = await service.retrieveRefund('re_missing')
      expect(result.ok).toBe(false)
    })
  })
})

describe('simulateStripeWebhook', () => {
  it('produces a verifiable signature', () => {
    const { payload, signature } = simulateStripeWebhook({ id: 'evt_x', type: 'charge.succeeded' }, 'whsec_test', 1_700_000_000)
    const hash = createHmac('sha256', 'whsec_test').update(`1700000000.${payload}`).digest('hex')
    expect(signature).toBe(`t=1700000000,v1=${hash}`)
  })
})
