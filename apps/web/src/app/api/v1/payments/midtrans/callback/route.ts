import { NextRequest, NextResponse } from 'next/server'
import { getProviderConfig } from '@/lib/payments/payment-config'
import { appendWebhookEvent, applyIntentToOrder, createPaymentStore } from '@/lib/payments/payment-store'
import { buildDefaultOrchestrator } from '@/lib/payments/payment-orchestrator'
import { constructMidtransNotification } from '@/lib/payments/midtrans-callback'
import { midtransStatusToPaymentStatus } from '@/lib/payments/midtrans-types'
import type { DomainEvent } from '@/lib/payments/payment-events'
import type { MidtransNotificationPayload } from '@/lib/payments/midtrans-types'

const globalStore = createPaymentStore()
const orchestrator = buildDefaultOrchestrator(globalStore)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await request.text()
  if (!body) {
    return NextResponse.json({ error: { code: 'empty_body', message: 'Empty request body' } }, { status: 400 })
  }
  const serverKey = getProviderConfig('midtrans').apiKey
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON' } }, { status: 400 })
  }
  let notification: MidtransNotificationPayload
  try {
    notification = constructMidtransNotification(parsed, { serverKey })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: { code: 'invalid_signature', message } }, { status: 401 })
  }
  const webhook = {
    id: notification.transaction_id,
    provider: 'midtrans' as const,
    type: `midtrans.${notification.transaction_status}`,
    apiVersion: 'v2',
    created: Math.floor(new Date(notification.transaction_time).getTime() / 1000),
    data: notification,
    livemode: getProviderConfig('midtrans').environment === 'production',
    pendingWebhooks: 1,
    signatureVerified: true,
    receivedAt: new Date().toISOString(),
  }
  const { isDuplicate } = appendWebhookEvent(globalStore, webhook)
  if (isDuplicate) {
    return NextResponse.json({ received: true, duplicate: true, eventId: webhook.id }, { status: 200 })
  }
  const domainEvent = applyMidtransNotification(globalStore, notification)
  return NextResponse.json({
    received: true,
    eventId: webhook.id,
    type: webhook.type,
    domainEvent: domainEvent?.type ?? null,
  }, { status: 200 })
}

function applyMidtransNotification(store: ReturnType<typeof createPaymentStore>, n: MidtransNotificationPayload): DomainEvent | null {
  const state = Array.from(store.orders.values()).find((s) => s.orderId === n.order_id)
  if (!state) return null
  const status = midtransStatusToPaymentStatus(n.transaction_status, n.fraud_status)
  applyIntentToOrder(store, {
    id: n.transaction_id,
    provider: 'midtrans',
    providerIntentId: n.transaction_id,
    status,
    amount: { amount: Number.parseFloat(n.gross_amount), currency: (n.currency ?? 'IDR').toUpperCase() as 'IDR' },
    captureMethod: 'automatic',
    confirmationMethod: 'automatic',
    customer: { email: 'unknown@example.com' },
    metadata: { orderId: n.order_id, orderNumber: state.orderNumber },
    createdAt: n.transaction_time,
    updatedAt: new Date().toISOString(),
  })
  if (status === 'succeeded') return { type: 'payment.succeeded', orderId: n.order_id, provider: 'midtrans', paymentIntentId: n.transaction_id, amount: Number.parseFloat(n.gross_amount), currency: (n.currency ?? 'IDR').toUpperCase(), occurredAt: new Date().toISOString() }
  if (status === 'failed' || status === 'expired') return { type: 'payment.failed', orderId: n.order_id, provider: 'midtrans', paymentIntentId: n.transaction_id, reason: n.transaction_status, occurredAt: new Date().toISOString() }
  if (status === 'cancelled') return { type: 'payment.cancelled', orderId: n.order_id, provider: 'midtrans', paymentIntentId: n.transaction_id, occurredAt: new Date().toISOString() }
  if (status === 'processing') return { type: 'payment.processing', orderId: n.order_id, provider: 'midtrans', paymentIntentId: n.transaction_id, occurredAt: new Date().toISOString() }
  if (status === 'refunded' || status === 'partially_refunded') return { type: 'payment.refunded', orderId: n.order_id, provider: 'midtrans', paymentIntentId: n.transaction_id, refundId: 'auto', amount: Number.parseFloat(n.gross_amount), currency: (n.currency ?? 'IDR').toUpperCase(), occurredAt: new Date().toISOString() }
  return null
}

export function getOrchestrator() {
  return orchestrator
}
