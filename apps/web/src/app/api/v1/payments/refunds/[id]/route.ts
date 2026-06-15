import { NextRequest, NextResponse } from 'next/server'
import { buildDefaultOrchestrator } from '@/lib/payments/payment-orchestrator'
import { createPaymentStore } from '@/lib/payments/payment-store'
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
  const result = await orchestrator.retrieveRefund(params.id, provider)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 })
  }
  return NextResponse.json({ refund: result.data, provider })
}

function parseProvider(request: NextRequest): PaymentProvider {
  const fromQuery = new URL(request.url).searchParams.get('provider')
  if (fromQuery === 'midtrans' || fromQuery === 'stripe') return fromQuery
  const fromHeader = request.headers.get('x-payment-provider')
  if (fromHeader === 'midtrans' || fromHeader === 'stripe') return fromHeader
  return 'stripe'
}
