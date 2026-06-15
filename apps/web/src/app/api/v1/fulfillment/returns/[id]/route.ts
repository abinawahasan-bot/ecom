import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { cancelReturn, getReturn, listReturnEvents, updateReturn } from '@/lib/fulfillment/return-service'
import type { Carrier, ReturnStatus, UpdateReturnInput } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface UpdateReturnBody {
  status?: string
  adminNotes?: string
  carrier?: string
  trackingNumber?: string
  restockingFee?: number
  shippingRefund?: number
  resolvedItems?: Array<{ productId: string; variantId: string; resolvedQuantity: number; resolvedAmount: number }>
  metadata?: Record<string, string | number | boolean | undefined>
  actorId?: string
  actorName?: string
}

export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  const ret = getReturn(store, id)
  if (!ret) {
    return NextResponse.json({ error: { code: 'not_found', message: `return '${id}' was not found` } }, { status: 404 })
  }
  return NextResponse.json({ return: ret, events: listReturnEvents(ret) })
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  let body: UpdateReturnBody
  try {
    body = (await request.json()) as UpdateReturnBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }

  const validStatuses = new Set(['requested', 'awaiting_approval', 'approved', 'rejected', 'shipped', 'received', 'inspecting', 'awaiting_refund', 'completed', 'cancelled'])
  if (body.status && !validStatuses.has(body.status)) {
    return NextResponse.json({ error: { code: 'invalid_status', message: `Unknown status '${body.status}'`, param: 'status' } }, { status: 400 })
  }

  const r = updateReturn(store, id, {
    ...(body.status !== undefined ? { status: body.status as ReturnStatus } : {}),
    ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes } : {}),
    ...(body.carrier !== undefined ? { carrier: body.carrier as Carrier } : {}),
    ...(body.trackingNumber !== undefined ? { trackingNumber: body.trackingNumber } : {}),
    ...(body.restockingFee !== undefined ? { restockingFee: body.restockingFee } : {}),
    ...(body.shippingRefund !== undefined ? { shippingRefund: body.shippingRefund } : {}),
    ...(body.resolvedItems !== undefined ? { resolvedItems: body.resolvedItems } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  } satisfies UpdateReturnInput, { ...(body.actorId !== undefined ? { id: body.actorId } : {}), ...(body.actorName !== undefined ? { name: body.actorName } : {}) })
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400 })
  }
  return NextResponse.json({ return: r.data })
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  const reason = request.headers.get('x-cancel-reason') ?? undefined
  const r = cancelReturn(store, id, reason)
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400 })
  }
  return NextResponse.json({ return: r.data })
}
