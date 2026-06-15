import { NextRequest, NextResponse } from 'next/server'
import { getProviderConfig } from '@/lib/payments/payment-config'
import { appendWebhookEvent, applyIntentToOrder, applyRefundToOrder, createPaymentStore } from '@/lib/payments/payment-store'
import { buildDefaultOrchestrator, PaymentOrchestrator } from '@/lib/payments/payment-orchestrator'
import { mapStripeStatusToInternal } from '@/lib/payments/payment-helpers'
import { mapStripeEventTypeToInternal } from '@/lib/payments/stripe-webhook'
import type { StripeEvent, StripePaymentIntentObject, StripeRefundObject } from '@/lib/payments/stripe-types'
import type { DomainEvent } from '@/lib/payments/payment-events'
import type { WebhookEvent } from '@/lib/payments/payment-types'

const globalStore = createPaymentStore()
const orchestrator = buildDefaultOrchestrator(globalStore)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest): Promise<NextResponse> {
  const signature = request.headers.get('stripe-signature')
  const body = await request.text()
  if (!body) {
    return NextResponse.json({ error: { code: 'empty_body', message: 'Empty request body' } }, { status: 400 })
  }

  const result = await orchestrator.processWebhook(body, signature, 'stripe')
  if (!result.ok || !result.data) {
    return NextResponse.json({ error: result.error ?? { code: 'verification_failed', message: 'Unknown' } }, { status: 400 })
  }

  const event: WebhookEvent = result.data
  const { isDuplicate } = appendWebhookEvent(globalStore, event)
  if (isDuplicate) {
    return NextResponse.json({ received: true, duplicate: true, eventId: event.id }, { status: 200 })
  }

  const stripeEvent = JSON.parse(body) as StripeEvent
  const mapped = mapStripeEventTypeToInternal(stripeEvent.type)
  const domainEvent: DomainEvent | null = applyStripeEvent(globalStore, stripeEvent)

  return NextResponse.json({
    received: true,
    eventId: event.id,
    type: event.type,
    domainEvent: domainEvent?.type ?? mapped.domainEvent,
    status: mapped.status,
  }, { status: 200 })
}

function applyStripeEvent(store: ReturnType<typeof createPaymentStore>, event: StripeEvent): DomainEvent | null {
  const obj = event.data.object as Record<string, unknown>
  const paymentIntentId = typeof obj['id'] === 'string' ? obj['id'] : ''
  const metaRecord = (obj['metadata'] && typeof obj['metadata'] === 'object') ? (obj['metadata'] as Record<string, unknown>) : null
  const orderId = metaRecord && typeof metaRecord['orderId'] === 'string' ? metaRecord['orderId'] : undefined
  if (typeof orderId !== 'string' || !orderId) return null
  const state = store.orders.get(orderId)
  if (!state) return null
  if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed' || event.type === 'payment_intent.canceled') {
    const pi = obj as unknown as StripePaymentIntentObject
    const internalStatus = mapStripeStatusToInternal(pi.status)
    const amount = pi.amount
    const currency = pi.currency.toUpperCase()
    applyIntentToOrder(store, {
      id: pi.id,
      provider: 'stripe',
      providerIntentId: pi.id,
      status: internalStatus,
      amount: { amount, currency: currency as 'USD' },
      captureMethod: 'automatic',
      confirmationMethod: 'automatic',
      customer: { email: pi.receipt_email ?? 'unknown@example.com' },
      metadata: { orderId, orderNumber: pi.metadata['orderNumber'] ?? state.orderNumber },
      createdAt: new Date(pi.created * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    })
    if (internalStatus === 'succeeded') {
      return { type: 'payment.succeeded', orderId, provider: 'stripe', paymentIntentId, amount, currency, occurredAt: new Date().toISOString() }
    }
    if (internalStatus === 'failed') {
      return { type: 'payment.failed', orderId, provider: 'stripe', paymentIntentId, reason: 'payment_failed', occurredAt: new Date().toISOString() }
    }
    return { type: 'payment.cancelled', orderId, provider: 'stripe', paymentIntentId, occurredAt: new Date().toISOString() }
  }
  if (event.type === 'charge.refunded' || event.type === 'refund.updated' || event.type === 'refund.created') {
    const refund = obj as unknown as StripeRefundObject
    if (refund.object === 'refund' && refund.payment_intent) {
      const orderState = Array.from(store.orders.values()).find((s) => s.providerIntentId === refund.payment_intent)
      if (orderState) {
        const refundAmount = refund.amount
        const refundCurrency = refund.currency.toUpperCase()
        applyRefundToOrder(store, refund.payment_intent, {
          id: refund.id,
          provider: 'stripe',
          providerRefundId: refund.id,
          paymentIntentId: refund.payment_intent,
          amount: { amount: refundAmount, currency: refundCurrency as 'USD' },
          reason: refund.reason,
          status: refund.status === 'canceled' ? 'cancelled' : refund.status,
          metadata: { orderId: orderState.orderId, orderNumber: orderState.orderNumber },
          createdAt: new Date(refund.created * 1000).toISOString(),
          updatedAt: new Date(refund.created * 1000).toISOString(),
        })
        return { type: 'payment.refunded', orderId: orderState.orderId, provider: 'stripe', paymentIntentId: refund.payment_intent, refundId: refund.id, amount: refundAmount, currency: refundCurrency, occurredAt: new Date().toISOString() }
      }
    }
  }
  return null
}

export function getOrchestrator(): PaymentOrchestrator {
  return orchestrator
}

export const STRIPE_WEBHOOK_PROVIDER_CONFIG = getProviderConfig('stripe')
