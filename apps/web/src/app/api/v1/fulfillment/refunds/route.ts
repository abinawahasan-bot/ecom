import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { listRefundsByOrderId } from '@/lib/fulfillment/fulfillment-store'
import { createRefund } from '@/lib/fulfillment/refund-service'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateRefundBody {
  orderId?: string
  orderNumber?: string
  paymentIntentId?: string
  returnId?: string
  customerId?: string
  customerEmail?: string
  amount?: number
  currency?: string
  method?: string
  reason?: string
  description?: string
  issuedBy?: string
  notes?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  let body: CreateRefundBody
  try {
    body = (await request.json()) as CreateRefundBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.orderId) return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }, { status: 400 })
  if (!body.customerId) return NextResponse.json({ error: { code: 'missing_customer_id', message: 'customerId is required', param: 'customerId' } }, { status: 400 })
  if (!body.customerEmail) return NextResponse.json({ error: { code: 'missing_customer_email', message: 'customerEmail is required', param: 'customerEmail' } }, { status: 400 })
  if (typeof body.amount !== 'number' || body.amount <= 0) return NextResponse.json({ error: { code: 'invalid_amount', message: 'amount must be a positive number', param: 'amount' } }, { status: 400 })
  if (!body.currency) return NextResponse.json({ error: { code: 'missing_currency', message: 'currency is required', param: 'currency' } }, { status: 400 })
  if (!body.method) return NextResponse.json({ error: { code: 'missing_method', message: 'method is required', param: 'method' } }, { status: 400 })
  if (!body.reason) return NextResponse.json({ error: { code: 'missing_reason', message: 'reason is required', param: 'reason' } }, { status: 400 })
  if (!body.issuedBy) return NextResponse.json({ error: { code: 'missing_issued_by', message: 'issuedBy is required', param: 'issuedBy' } }, { status: 400 })

  const r = createRefund(store, {
    orderId: body.orderId,
    orderNumber: body.orderNumber ?? body.orderId,
    ...(body.paymentIntentId !== undefined ? { paymentIntentId: body.paymentIntentId } : {}),
    ...(body.returnId !== undefined ? { returnId: body.returnId } : {}),
    customerId: body.customerId,
    customerEmail: body.customerEmail,
    amount: body.amount,
    currency: body.currency as Parameters<typeof createRefund>[1]['currency'],
    method: body.method as Parameters<typeof createRefund>[1]['method'],
    reason: body.reason as Parameters<typeof createRefund>[1]['reason'],
    ...(body.description !== undefined ? { description: body.description } : {}),
    issuedBy: body.issuedBy,
    ...(body.notes !== undefined ? { notes: body.notes } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  })
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: 400 })
  }
  return NextResponse.json({ refund: r.data, refundId: r.data?.id, refundNumber: r.data?.refundNumber }, { status: 201 })
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  const orderId = request.nextUrl.searchParams.get('orderId')
  if (orderId) {
    return NextResponse.json({ refunds: listRefundsByOrderId(store, orderId), orderId })
  }
  return NextResponse.json({ refunds: Array.from(store.refunds.values()) })
}
