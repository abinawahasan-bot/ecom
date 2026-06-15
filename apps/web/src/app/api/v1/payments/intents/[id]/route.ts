import { NextRequest, NextResponse } from 'next/server'
import { buildDefaultOrchestrator } from '@/lib/payments/payment-orchestrator'
import { applyIntentToOrder, createPaymentStore } from '@/lib/payments/payment-store'
import type { PaymentProvider } from '@/lib/payments/payment-types'

const store = createPaymentStore()
const orchestrator = buildDefaultOrchestrator(store)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface RouteParams {
  params: { id: string }
}

export async function GET(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const provider = parseProvider(_request)
  const result = await orchestrator.retrievePaymentIntent(params.id, provider)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 })
  }
  if (result.data) applyIntentToOrder(store, result.data)
  return NextResponse.json({ intent: result.data, provider })
}

export async function POST(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const provider = parseProvider(_request)
  let body: { simulatedStatus?: string; returnUrl?: string; paymentMethodData?: Record<string, unknown> } = {}
  try {
    body = (await _request.json()) as typeof body
  } catch {
    body = {}
  }
  const paymentMethodData = body.paymentMethodData ?? {}
  if (body.simulatedStatus) {
    paymentMethodData['simulated_status'] = body.simulatedStatus
  }
  if (body.returnUrl) {
    paymentMethodData['return_url'] = body.returnUrl
  }
  const result = await orchestrator.confirmPaymentIntent(params.id, provider, paymentMethodData)
  if (!result.ok) {
    return NextResponse.json({ error: result.error, intent: result.data ?? null }, { status: 402 })
  }
  if (result.data) applyIntentToOrder(store, result.data)
  return NextResponse.json({ intent: result.data, provider })
}

export async function DELETE(_request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const provider = parseProvider(_request)
  const reason = _request.headers.get('x-cancel-reason') ?? undefined
  const result = await orchestrator.cancelPaymentIntent(params.id, provider, reason)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }
  if (result.data) applyIntentToOrder(store, result.data)
  return NextResponse.json({ intent: result.data, provider })
}

function parseProvider(request: NextRequest): PaymentProvider {
  const fromQuery = new URL(request.url).searchParams.get('provider')
  if (fromQuery === 'midtrans' || fromQuery === 'stripe') return fromQuery
  const fromHeader = request.headers.get('x-payment-provider')
  if (fromHeader === 'midtrans' || fromHeader === 'stripe') return fromHeader
  return 'stripe'
}
