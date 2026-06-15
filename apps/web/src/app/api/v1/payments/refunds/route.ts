import { NextRequest, NextResponse } from 'next/server'
import { buildDefaultOrchestrator } from '@/lib/payments/payment-orchestrator'
import { applyRefundToOrder, createPaymentStore, newIdempotencyKey } from '@/lib/payments/payment-store'
import type { CreateRefundInput, PaymentProvider } from '@/lib/payments/payment-types'

const store = createPaymentStore()
const orchestrator = buildDefaultOrchestrator(store)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateRefundRequestBody {
  paymentIntentId: string
  amount?: { amount: number; currency: string }
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'expired_uncaptured_charge' | 'admin_adjustment'
  description?: string
  provider?: PaymentProvider
  metadata?: Record<string, string | undefined>
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: CreateRefundRequestBody
  try {
    body = (await request.json()) as CreateRefundRequestBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  const validation = validateCreateRefundRequest(body)
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }
  const idemKey = request.headers.get('idempotency-key') ?? newIdempotencyKey()
  const provider = body.provider ?? 'stripe'
  const result = await orchestrator.createRefund({ ...validation.value, idempotencyKey: idemKey }, provider)
  if (!result.ok) {
    return NextResponse.json({ error: result.error, requestId: result.requestId ?? null }, { status: 400 })
  }
  if (result.data) {
    const orderState = applyRefundToOrder(store, result.data.paymentIntentId, result.data)
    if (!orderState) {
      return NextResponse.json({ error: { code: 'order_not_found', message: 'Order not found for this payment intent' } }, { status: 404 })
    }
  }
  return NextResponse.json({ refund: result.data, requestId: result.requestId ?? null, idempotencyKey: idemKey }, { status: 201 })
}

function validateCreateRefundRequest(body: CreateRefundRequestBody): { ok: true; value: CreateRefundInput } | { ok: false; error: { code: string; message: string; param?: string } } {
  if (!body.paymentIntentId) return { ok: false, error: { code: 'missing_payment_intent', message: 'paymentIntentId is required', param: 'paymentIntentId' } }
  if (!body.reason) return { ok: false, error: { code: 'missing_reason', message: 'reason is required', param: 'reason' } }
  let amount: { amount: number; currency: CreateRefundInput['amount'] extends { currency: infer C } ? C : never } | undefined
  if (body.amount) {
    if (typeof body.amount.amount !== 'number' || body.amount.amount <= 0) {
      return { ok: false, error: { code: 'invalid_amount', message: 'amount.amount must be positive', param: 'amount.amount' } }
    }
    if (!body.amount.currency || body.amount.currency.length !== 3) {
      return { ok: false, error: { code: 'invalid_currency', message: 'amount.currency must be 3 letters', param: 'amount.currency' } }
    }
    amount = { amount: body.amount.amount, currency: body.amount.currency.toUpperCase() as never }
  }
  return {
    ok: true,
    value: {
      paymentIntentId: body.paymentIntentId,
      reason: body.reason,
      ...(amount ? { amount } : {}),
      ...(body.description ? { description: body.description } : {}),
      ...(body.metadata ? { metadata: body.metadata } : {}),
    },
  }
}

export function getOrchestrator() {
  return orchestrator
}
