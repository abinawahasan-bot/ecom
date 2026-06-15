import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { getRefund, transitionRefund } from '@/lib/fulfillment/refund-service'
import type { RefundStatus } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface TransitionRefundBody {
  status?: string
  failureReason?: string
  approvedBy?: string
}

export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  const refund = getRefund(store, id)
  if (!refund) {
    return NextResponse.json({ error: { code: 'not_found', message: `refund '${id}' was not found` } }, { status: 404 })
  }
  return NextResponse.json({ refund })
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  let body: TransitionRefundBody
  try {
    body = (await request.json()) as TransitionRefundBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.status) return NextResponse.json({ error: { code: 'missing_status', message: 'status is required', param: 'status' } }, { status: 400 })

  const valid = new Set(['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'requires_action'])
  if (!valid.has(body.status)) {
    return NextResponse.json({ error: { code: 'invalid_status', message: `Unknown status '${body.status}'`, param: 'status' } }, { status: 400 })
  }

  const r = transitionRefund(store, id, body.status as RefundStatus, {
    ...(body.failureReason !== undefined ? { failureReason: body.failureReason } : {}),
    ...(body.approvedBy !== undefined ? { approvedBy: body.approvedBy } : {}),
  })
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400 })
  }
  return NextResponse.json({ refund: r.data })
}
