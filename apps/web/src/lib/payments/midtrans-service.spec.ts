import { describe, it, expect, beforeEach } from 'vitest'
import { MidtransPaymentService } from './midtrans-service'
import { simulateMidtransNotification } from './midtrans-callback'
import type { ProviderServiceConfig } from './payment-types'

const MIDTRANS_CONFIG: ProviderServiceConfig = {
  provider: 'midtrans',
  apiKey: 'SB-Mid-server-test',
  webhookSecret: 'verify-key',
  environment: 'sandbox',
  apiBaseUrl: 'https://api.sandbox.midtrans.com/v2',
  defaultCurrency: 'IDR',
  timeoutMs: 30_000,
}

describe('MidtransPaymentService', () => {
  let service: MidtransPaymentService

  beforeEach(() => {
    service = new MidtransPaymentService(undefined, MIDTRANS_CONFIG)
  })

  describe('createPaymentIntent — success path', () => {
    it('creates a transaction in pending state', async () => {
      const result = await service.createPaymentIntent({
        orderId: 'ord-1',
        orderNumber: 'ORD-001',
        amount: { amount: 100_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('processing')
      expect(result.data?.provider).toBe('midtrans')
      expect(result.data?.redirectUrl).toBeDefined()
    })
    it('rejects zero amount', async () => {
      const result = await service.createPaymentIntent({
        orderId: 'ord-zero',
        orderNumber: 'ORD-Z',
        amount: { amount: 0, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(false)
    })
  })

  describe('createPaymentIntent — failure path', () => {
    it('rejects configured failure scenario', async () => {
      service.setFailureScenario('ord-fail', { code: 'card_declined', message: 'Declined' })
      const result = await service.createPaymentIntent({
        orderId: 'ord-fail',
        orderNumber: 'ORD-F',
        amount: { amount: 50_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      expect(result.ok).toBe(false)
      expect(result.data?.status).toBe('failed')
    })
  })

  describe('retrievePaymentIntent', () => {
    it('returns transaction details', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-2',
        orderNumber: 'ORD-002',
        amount: { amount: 200_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.retrievePaymentIntent(created.data!.id)
      expect(result.ok).toBe(true)
    })
    it('returns error for missing transaction', async () => {
      const result = await service.retrievePaymentIntent('tx-missing')
      expect(result.ok).toBe(false)
    })
  })

  describe('confirmPaymentIntent', () => {
    it('updates transaction state', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-3',
        orderNumber: 'ORD-003',
        amount: { amount: 300_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('succeeded')
    })
  })

  describe('cancelPaymentIntent', () => {
    it('cancels a pending transaction', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-4',
        orderNumber: 'ORD-004',
        amount: { amount: 400_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.cancelPaymentIntent(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('cancelled')
    })
    it('rejects cancel of settled transaction', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-5',
        orderNumber: 'ORD-005',
        amount: { amount: 500_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      const result = await service.cancelPaymentIntent(created.data!.id)
      expect(result.ok).toBe(false)
    })
  })

  describe('refund flow — success', () => {
    it('creates a refund and marks transaction refunded', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-6',
        orderNumber: 'ORD-006',
        amount: { amount: 600_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(true)
      expect(result.data?.status).toBe('succeeded')
    })
    it('handles partial refund', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-7',
        orderNumber: 'ORD-007',
        amount: { amount: 1_000_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        amount: { amount: 200_000, currency: 'IDR' },
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(true)
      const intent = await service.retrievePaymentIntent(created.data!.id)
      expect(intent.data?.status).toBe('partially_refunded')
    })
  })

  describe('refund flow — failure', () => {
    it('rejects refund of non-settled transaction', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-8',
        orderNumber: 'ORD-008',
        amount: { amount: 800_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      const result = await service.createRefund({
        paymentIntentId: created.data!.id,
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(false)
    })
    it('returns error for missing transaction', async () => {
      const result = await service.createRefund({
        paymentIntentId: 'tx-missing',
        reason: 'requested_by_customer',
      })
      expect(result.ok).toBe(false)
    })
  })

  describe('listRefunds / retrieveRefund', () => {
    it('returns the refund', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-9',
        orderNumber: 'ORD-009',
        amount: { amount: 900_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      const refund = await service.createRefund({ paymentIntentId: created.data!.id, reason: 'requested_by_customer' })
      const result = await service.retrieveRefund(refund.data!.id)
      expect(result.ok).toBe(true)
    })
    it('returns error for missing refund', async () => {
      const result = await service.retrieveRefund('refund-missing')
      expect(result.ok).toBe(false)
    })
    it('lists refunds for a transaction', async () => {
      const created = await service.createPaymentIntent({
        orderId: 'ord-10',
        orderNumber: 'ORD-010',
        amount: { amount: 1_000_000, currency: 'IDR' },
        customer: { email: 'a@b.com' },
      })
      await service.confirmPaymentIntent(created.data!.id, { simulated_status: 'settlement' })
      await service.createRefund({ paymentIntentId: created.data!.id, reason: 'requested_by_customer' })
      const result = await service.listRefunds(created.data!.id)
      expect(result.ok).toBe(true)
      expect(result.data?.length).toBe(1)
    })
  })

  describe('callback/webhook processing', () => {
    it('processes a settlement notification', () => {
      const payload = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'settlement',
        transaction_id: 'tx-1',
        status_message: 'Success',
        status_code: '200',
        payment_type: 'credit_card',
        order_id: 'ord-9',
        merchant_id: 'M001',
        gross_amount: '900000',
      }, MIDTRANS_CONFIG.apiKey)
      const { isDuplicate, updated } = service.processNotification(payload)
      expect(isDuplicate).toBe(false)
      expect(updated?.transaction_status).toBe('settlement')
    })
    it('processes an expire notification', () => {
      const payload = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'expire',
        transaction_id: 'tx-2',
        status_message: 'Expired',
        status_code: '407',
        payment_type: 'credit_card',
        order_id: 'ord-10',
        merchant_id: 'M001',
        gross_amount: '1000000',
      }, MIDTRANS_CONFIG.apiKey)
      const result = service.processNotification(payload)
      expect(result.isDuplicate).toBe(false)
      expect(result.updated?.transaction_status).toBe('expire')
    })
    it('handles duplicate notifications', () => {
      const payload = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'settlement',
        transaction_id: 'tx-dup',
        status_message: 'Success',
        status_code: '200',
        payment_type: 'credit_card',
        order_id: 'ord-dup',
        merchant_id: 'M001',
        gross_amount: '50000',
      }, MIDTRANS_CONFIG.apiKey)
      service.processNotification(payload)
      const result = service.processNotification(payload)
      expect(result.isDuplicate).toBe(true)
    })
    it('verifies webhook signature', async () => {
      const payload = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'settlement',
        transaction_id: 'tx-3',
        status_message: 'Success',
        status_code: '200',
        payment_type: 'credit_card',
        order_id: 'ord-11',
        merchant_id: 'M001',
        gross_amount: '110000',
      }, MIDTRANS_CONFIG.apiKey)
      const result = await service.constructEventFromPayload(JSON.stringify(payload), null)
      expect(result.ok).toBe(true)
    })
    it('rejects webhook with bad signature', async () => {
      const payload = simulateMidtransNotification({
        transaction_time: '2024-01-01 12:00:00',
        transaction_status: 'settlement',
        transaction_id: 'tx-4',
        status_message: 'Success',
        status_code: '200',
        payment_type: 'credit_card',
        order_id: 'ord-12',
        merchant_id: 'M001',
        gross_amount: '120000',
      }, 'WRONG_KEY')
      const result = await service.constructEventFromPayload(JSON.stringify(payload), null)
      expect(result.ok).toBe(false)
      expect(result.error?.code).toBe('invalid_signature')
    })
  })
})
