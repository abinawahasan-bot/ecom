import type { OrderPaymentState } from './payment-store'
import { midtransStatusToPaymentStatus } from './midtrans-types'
import { mapStripeEventTypeToInternal } from './stripe-webhook'
import type { PaymentIntent, Refund, WebhookEvent } from './payment-types'

export type DomainEvent =
  | { type: 'payment.succeeded'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; amount: number; currency: string; occurredAt: string }
  | { type: 'payment.failed'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; reason: string; occurredAt: string }
  | { type: 'payment.processing'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; occurredAt: string }
  | { type: 'payment.cancelled'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; reason?: string; occurredAt: string }
  | { type: 'payment.refunded'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; refundId: string; amount: number; currency: string; occurredAt: string }
  | { type: 'payment.refund_failed'; orderId: string; provider: 'stripe' | 'midtrans'; paymentIntentId: string; refundId: string; reason: string; occurredAt: string }
  | { type: 'webhook.received'; provider: 'stripe' | 'midtrans'; eventId: string; eventType: string; occurredAt: string }
  | { type: 'webhook.duplicate'; provider: 'stripe' | 'midtrans'; eventId: string; eventType: string; occurredAt: string }
  | { type: 'webhook.signature_invalid'; provider: 'stripe' | 'midtrans'; occurredAt: string; source: string }

export function eventFromWebhook(
  webhook: WebhookEvent,
  state: OrderPaymentState | null,
): DomainEvent | null {
  if (webhook.provider === 'stripe') {
    const mapped = mapStripeEventTypeToInternal(webhook.type)
    if (mapped.domainEvent === 'unknown') return null
    if (!state) return null
    const intentId = state.providerIntentId ?? ''
    const orderId = state.orderId
    const amount = state.totalAmount
    const currency = state.currency
    switch (mapped.domainEvent) {
      case 'payment.succeeded':
        return { type: 'payment.succeeded', orderId, provider: 'stripe', paymentIntentId: intentId, amount, currency, occurredAt: new Date().toISOString() }
      case 'payment.failed':
        return { type: 'payment.failed', orderId, provider: 'stripe', paymentIntentId: intentId, reason: state.lastError?.message ?? 'unknown', occurredAt: new Date().toISOString() }
      case 'payment.cancelled':
        return { type: 'payment.cancelled', orderId, provider: 'stripe', paymentIntentId: intentId, occurredAt: new Date().toISOString() }
      case 'payment.processing':
        return { type: 'payment.processing', orderId, provider: 'stripe', paymentIntentId: intentId, occurredAt: new Date().toISOString() }
      case 'refund.succeeded':
        return { type: 'payment.refunded', orderId, provider: 'stripe', paymentIntentId: intentId, refundId: 'unknown', amount, currency, occurredAt: new Date().toISOString() }
      case 'refund.failed':
        return { type: 'payment.refund_failed', orderId, provider: 'stripe', paymentIntentId: intentId, refundId: 'unknown', reason: 'unknown', occurredAt: new Date().toISOString() }
      default:
        return null
    }
  }
  if (webhook.provider === 'midtrans') {
    const statusPart = webhook.type.replace(/^midtrans\./, '')
    const status = midtransStatusToPaymentStatus(statusPart as 'capture' | 'settlement' | 'pending' | 'authorize' | 'deny' | 'cancel' | 'failure' | 'expire' | 'refund' | 'partial_refund' | 'chargeback' | 'partial_chargeback')
    const intentId = state?.providerIntentId ?? ''
    const orderId = state?.orderId ?? ''
    const amount = state?.totalAmount ?? 0
    const currency = state?.currency ?? 'IDR'
    if (status === 'succeeded') {
      return { type: 'payment.succeeded', orderId, provider: 'midtrans', paymentIntentId: intentId, amount, currency, occurredAt: new Date().toISOString() }
    }
    if (status === 'failed' || status === 'expired') {
      return { type: 'payment.failed', orderId, provider: 'midtrans', paymentIntentId: intentId, reason: status, occurredAt: new Date().toISOString() }
    }
    if (status === 'cancelled') {
      return { type: 'payment.cancelled', orderId, provider: 'midtrans', paymentIntentId: intentId, occurredAt: new Date().toISOString() }
    }
    if (status === 'processing') {
      return { type: 'payment.processing', orderId, provider: 'midtrans', paymentIntentId: intentId, occurredAt: new Date().toISOString() }
    }
    if (status === 'refunded' || status === 'partially_refunded') {
      return { type: 'payment.refunded', orderId, provider: 'midtrans', paymentIntentId: intentId, refundId: 'auto', amount, currency, occurredAt: new Date().toISOString() }
    }
    return null
  }
  return null
}

export function eventFromIntent(intent: PaymentIntent): DomainEvent | null {
  if (intent.status === 'succeeded') {
    return { type: 'payment.succeeded', orderId: intent.metadata.orderId, provider: intent.provider, paymentIntentId: intent.providerIntentId, amount: intent.amount.amount, currency: intent.amount.currency, occurredAt: new Date().toISOString() }
  }
  if (intent.status === 'failed') {
    return { type: 'payment.failed', orderId: intent.metadata.orderId, provider: intent.provider, paymentIntentId: intent.providerIntentId, reason: intent.lastError?.message ?? 'unknown', occurredAt: new Date().toISOString() }
  }
  if (intent.status === 'cancelled') {
    return { type: 'payment.cancelled', orderId: intent.metadata.orderId, provider: intent.provider, paymentIntentId: intent.providerIntentId, occurredAt: new Date().toISOString() }
  }
  if (intent.status === 'processing') {
    return { type: 'payment.processing', orderId: intent.metadata.orderId, provider: intent.provider, paymentIntentId: intent.providerIntentId, occurredAt: new Date().toISOString() }
  }
  return null
}

export function eventFromRefund(refund: Refund, orderId: string): DomainEvent {
  if (refund.status === 'succeeded') {
    return { type: 'payment.refunded', orderId, provider: refund.provider, paymentIntentId: refund.paymentIntentId, refundId: refund.providerRefundId, amount: refund.amount.amount, currency: refund.amount.currency, occurredAt: new Date().toISOString() }
  }
  return { type: 'payment.refund_failed', orderId, provider: refund.provider, paymentIntentId: refund.paymentIntentId, refundId: refund.providerRefundId, reason: refund.failureReason ?? 'unknown', occurredAt: new Date().toISOString() }
}
