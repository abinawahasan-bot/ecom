import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { getInvoice, markInvoiceAsViewed, recordInvoicePayment, recordInvoiceRefund, updateInvoiceStatus } from '@/lib/fulfillment/invoice-service'
import type { InvoiceStatus } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface UpdateInvoiceBody {
  status?: string
  amount?: number
  action?: string
}

export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  const invoice = getInvoice(store, id)
  if (!invoice) {
    return NextResponse.json({ error: { code: 'not_found', message: `invoice '${id}' was not found` } }, { status: 404 })
  }
  return NextResponse.json({ invoice })
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  let body: UpdateInvoiceBody
  try {
    body = (await request.json()) as UpdateInvoiceBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }

  if (body.action === 'record_payment' && typeof body.amount === 'number') {
    const r = recordInvoicePayment(store, id, body.amount)
    if (!r.ok) {
      return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400 })
    }
    return NextResponse.json({ invoice: r.data })
  }
  if (body.action === 'record_refund' && typeof body.amount === 'number') {
    const r = recordInvoiceRefund(store, id, body.amount)
    if (!r.ok) {
      return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : 400 })
    }
    return NextResponse.json({ invoice: r.data })
  }
  if (body.action === 'mark_viewed') {
    const r = markInvoiceAsViewed(store, id)
    if (!r.ok) {
      return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : 400 })
    }
    return NextResponse.json({ invoice: r.data })
  }
  if (body.status) {
    const r = updateInvoiceStatus(store, id, body.status as InvoiceStatus)
    if (!r.ok) {
      return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400 })
    }
    return NextResponse.json({ invoice: r.data })
  }
  return NextResponse.json({ error: { code: 'invalid_request', message: 'Either action or status is required' } }, { status: 400 })
}
