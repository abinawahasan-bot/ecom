import { NextRequest, NextResponse } from 'next/server'
import { buildDefaultOrchestrator } from '@/lib/payments/payment-orchestrator'
import { applyIntentToOrder, createPaymentStore, newIdempotencyKey } from '@/lib/payments/payment-store'
import type { CreatePaymentInput, PaymentProvider } from '@/lib/payments/payment-types'

const store = createPaymentStore()
const orchestrator = buildDefaultOrchestrator(store)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateIntentRequestBody {
  orderId: string
  orderNumber: string
  amount: { amount: number; currency: string }
  provider?: PaymentProvider
  customer: { id?: string; email: string; firstName?: string; lastName?: string; phone?: string }
  paymentMethodKind?: CreatePaymentInput['paymentMethodKind']
  returnUrl?: string
  cancelUrl?: string
  description?: string
  metadata?: Record<string, string | undefined>
  captureMethod?: 'automatic' | 'manual'
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: CreateIntentRequestBody
  try {
    body = (await request.json()) as CreateIntentRequestBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }

  const validation = validateCreateIntentRequest(body)
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }

  const idemKey = request.headers.get('idempotency-key') ?? newIdempotencyKey()
  const input: CreatePaymentInput = validation.value
  const result = await orchestrator.createPaymentIntent({ ...input, idempotencyKey: idemKey }, body.provider ?? 'stripe')
  if (!result.ok) {
    return NextResponse.json({ error: result.error, requestId: result.requestId ?? null }, { status: 402 })
  }
  if (result.data) applyIntentToOrder(store, result.data)
  return NextResponse.json({ intent: result.data, requestId: result.requestId ?? null, idempotencyKey: idemKey }, { status: 201 })
}

function validateCreateIntentRequest(body: CreateIntentRequestBody): { ok: true; value: CreatePaymentInput } | { ok: false; error: { code: string; message: string; param?: string } } {
  if (!body.orderId) return { ok: false, error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }
  if (!body.orderNumber) return { ok: false, error: { code: 'missing_order_number', message: 'orderNumber is required', param: 'orderNumber' } }
  if (!body.amount || typeof body.amount.amount !== 'number' || body.amount.amount <= 0) {
    return { ok: false, error: { code: 'invalid_amount', message: 'amount.amount must be a positive number', param: 'amount.amount' } }
  }
  if (!body.amount.currency || typeof body.amount.currency !== 'string' || body.amount.currency.length !== 3) {
    return { ok: false, error: { code: 'invalid_currency', message: 'amount.currency must be a 3-letter currency code', param: 'amount.currency' } }
  }
  if (!body.customer || !body.customer.email) {
    return { ok: false, error: { code: 'missing_customer', message: 'customer.email is required', param: 'customer.email' } }
  }
  if (body.provider && body.provider !== 'stripe' && body.provider !== 'midtrans') {
    return { ok: false, error: { code: 'invalid_provider', message: 'provider must be stripe or midtrans', param: 'provider' } }
  }
  return {
    ok: true,
    value: {
      orderId: body.orderId,
      orderNumber: body.orderNumber,
      amount: { amount: body.amount.amount, currency: body.amount.currency.toUpperCase() as CreatePaymentInput['amount']['currency'] },
      customer: body.customer,
      ...(body.paymentMethodKind ? { paymentMethodKind: body.paymentMethodKind } : {}),
      ...(body.returnUrl ? { returnUrl: body.returnUrl } : {}),
      ...(body.cancelUrl ? { cancelUrl: body.cancelUrl } : {}),
      ...(body.description ? { description: body.description } : {}),
      ...(body.captureMethod ? { captureMethod: body.captureMethod } : {}),
      ...(body.metadata ? { metadata: body.metadata } : {}),
    },
  }
}

export function getOrchestrator() {
  return orchestrator
}
