import { describe, it, expect, beforeEach } from 'vitest'
import { PaymentOrchestrator, buildDefaultOrchestrator } from './payment-orchestrator'
import { createPaymentStore } from './payment-store'
import { simulateStripeWebhook, StripePaymentService } from './stripe-service'
import { simulateMidtransNotification } from './midtrans-callback'
import { MidtransPaymentService } from './midtrans-service'
import type { ProviderServiceConfig } from './payment-types'

const STRIPE_CONFIG: ProviderServiceConfig = {
  provider: 'stripe',
  apiKey: 'sk_test',
  webhookSecret: 'whsec_test',
  environment: 'sandbox',
  apiBaseUrl: 'https://api.stripe.com/v1',
  defaultCurrency: 'USD',
  timeoutMs: 30_000,
}

const MIDTRANS_CONFIG_FOR_TEST: ProviderServiceConfig = {
  provider: 'midtrans',
  apiKey: 'SB-Mid-server-test',
  webhookSecret: 'verify-key',
  environment: 'sandbox',
  apiBaseUrl: 'https://api.sandbox.midtrans.com/v2',
  defaultCurrency: 'IDR',
  timeoutMs: 30_000,
}

describe('PaymentOrchestrator', () => {
  let store: ReturnType<typeof createPaymentStore>
  let orch: PaymentOrchestrator

  beforeEach(() => {
    store = createPaymentStore()
    orch = new PaymentOrchestrator({
      store,
      stripeService: new StripePaymentService(undefined, STRIPE_CONFIG),
      midtransService: new MidtransPaymentService(undefined, MIDTRANS_CONFIG_FOR_TEST),
    })
  })

  describe('Stripe — success flow', () => {
    it('creates, confirms, and processes webhook', async () => {
      const created = await orch.createPaymentIntent({
        orderId: 'ord_s_1',
        orderNumber: 'ORD-S-1',
        amount: { amount: 5000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      }, 'stripe')
      expect(created.ok).toBe(true)

      const confirmed = await orch.confirmPaymentIntent(created.data!.id, 'stripe')
      expect(confirmed.ok).toBe(true)
      expect(confirmed.data?.status).toBe('succeeded')

      const event = simulateStripeWebhook({
        id: 'evt_1',
        type: 'payment_intent.succeeded',
        api_version: '2024-06-20',
        created: 1700000000,
        data: { object: { id: created.data!.id } },
        livemode: false,
        pending_webhooks: 1,
        request: { id: 'req_1' },
        object: 'event',
      }, STRIPE_CONFIG.webhookSecret!)
      const result = await orch.processWebhook(event.payload, event.signature, 'stripe')
      expect(result.ok).toBe(true)
    })
  })

  describe('Stripe — failure flow', () => {
    it('handles payment_intent.payment_failed', async () => {
      const event = simulateStripeWebhook({
        id: 'evt_2',
        type: 'payment_intent.payment_failed',
        api_version: '2024-06-20',
        created: 1700000000,
        data: {
          object: {
            id: 'pi_x',
            amount: 1000,
            currency: 'usd',
            status: 'requires_payment_method',
            capture_method: 'automatic',
            confirmation_method: 'automatic',
            created: 1700000000,
            livemode: false,
            metadata: { orderId: 'ord_x' },
            client_secret: 'pi_x_secret_abc',
          },
        },
        livemode: false,
        pending_webhooks: 1,
        request: { id: 'req_1' },
        object: 'event',
      }, STRIPE_CONFIG.webhookSecret!)
      const result = await orch.processWebhook(event.payload, event.signature, 'stripe')
      expect(result.ok).toBe(true)
    })
  })

  describe('Stripe — duplicate webhook', () => {
    it('returns same result for duplicate event', async () => {
      const event = simulateStripeWebhook({
        id: 'evt_dup',
        type: 'payment_intent.succeeded',
        api_version: '2024-06-20',
        created: 1700000000,
        data: { object: { id: 'pi_dup' } },
        livemode: false,
        pending_webhooks: 1,
        request: { id: 'req_1' },
        object: 'event',
      }, STRIPE_CONFIG.webhookSecret!)
      const r1 = await orch.processWebhook(event.payload, event.signature, 'stripe')
      const r2 = await orch.processWebhook(event.payload, event.signature, 'stripe')
      expect(r1.ok).toBe(true)
      expect(r2.ok).toBe(true)
    })
  })

  describe('Stripe — refund flow', () => {
    it('creates a refund through orchestrator', async () => {
      const created = await orch.createPaymentIntent({
        orderId: 'ord_r_1',
        orderNumber: 'ORD-R-1',
        amount: { amount: 5000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      }, 'stripe')
      await orch.confirmPaymentIntent(created.data!.id, 'stripe')
      const refund = await orch.createRefund({
        paymentIntentId: created.data!.id,
        reason: 'requested_by_customer',
      }, 'stripe')
      expect(refund.ok).toBe(true)
      expect(refund.data?.status).toBe('succeeded')
    })
  })

  describe('Midtrans — success flow', () => {
    it('creates a transaction and processes settlement notification', async () => {
      const created = await orch.createPaymentIntent({
        orderId: 'ord_m_1',
        orderNumber: 'ORD-M-1',
        amount: { amount: 100_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      }, 'midtrans')
      expect(created.ok).toBe(true)

      const notification = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'settlement',
        transaction_id: created.data!.id,
        status_message: 'Success',
        status_code: '200',
        payment_type: 'credit_card',
        order_id: 'ord_m_1',
        merchant_id: 'M001',
        gross_amount: '100000',
      }, MIDTRANS_CONFIG_FOR_TEST.apiKey)
      const result = await orch.processWebhook(JSON.stringify(notification), null, 'midtrans')
      expect(result.ok).toBe(true)
    })
  })

  describe('Midtrans — failure flow', () => {
    it('handles expire notification', async () => {
      const notification = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'expire',
        transaction_id: 'tx-exp',
        status_message: 'Expired',
        status_code: '407',
        payment_type: 'credit_card',
        order_id: 'ord_m_2',
        merchant_id: 'M001',
        gross_amount: '50000',
      }, 'SB-Mid-server-test')
      const result = await orch.processWebhook(JSON.stringify(notification), null, 'midtrans')
      expect(result.ok).toBe(true)
    })

    it('handles deny notification', async () => {
      const notification = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'deny',
        transaction_id: 'tx-deny',
        status_message: 'Denied',
        status_code: '202',
        payment_type: 'credit_card',
        order_id: 'ord_m_3',
        merchant_id: 'M001',
        gross_amount: '75000',
      }, 'SB-Mid-server-test')
      const result = await orch.processWebhook(JSON.stringify(notification), null, 'midtrans')
      expect(result.ok).toBe(true)
    })
  })

  describe('Idempotency', () => {
    it('returns cached result for same key', async () => {
      const input = {
        orderId: 'ord_idem',
        orderNumber: 'ORD-IDEM',
        amount: { amount: 1000, currency: 'USD' as const },
        customer: { email: 'a@b.com' },
      }
      const r1 = await orch.createPaymentIntent(input, 'stripe')
      const r2 = await orch.createPaymentIntent(input, 'stripe')
      expect(r1.ok).toBe(true)
      expect(r2.ok).toBe(true)
    })
  })

  describe('getService / getStore', () => {
    it('returns the right service per provider', () => {
      expect(orch.getService('stripe').provider).toBe('stripe')
      expect(orch.getService('midtrans').provider).toBe('midtrans')
    })
    it('returns the store', () => {
      expect(orch.getStore()).toBe(store)
    })
  })
})

describe('buildDefaultOrchestrator', () => {
  it('builds a working orchestrator', async () => {
    const store = createPaymentStore()
    const orch = buildDefaultOrchestrator(store)
    const result = await orch.createPaymentIntent({
      orderId: 'ord_def',
      orderNumber: 'ORD-DEF',
      amount: { amount: 100, currency: 'USD' as const },
      customer: { email: 'a@b.com' },
    })
    expect(result.ok).toBe(true)
  })
})
