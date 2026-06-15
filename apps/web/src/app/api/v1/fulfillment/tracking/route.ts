import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { addTrackingEvent, getOrderTracking } from '@/lib/fulfillment/tracking-service'
import type { CreateTrackingEventInput, OrderTrackingStatus, TrackingEventSource, TrackingEventType } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface AddTrackingEventBody {
  orderId?: string
  orderNumber?: string
  type?: string
  status?: string
  title?: string
  description?: string
  location?: string
  occurredAt?: string
  source?: string
  actorId?: string
  actorName?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  const orderId = request.nextUrl.searchParams.get('orderId')
  if (!orderId) {
    return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId query param is required', param: 'orderId' } }, { status: 400 })
  }
  const tracking = getOrderTracking(store, orderId)
  if (!tracking) {
    return NextResponse.json({ error: { code: 'not_found', message: `tracking for order '${orderId}' was not found` } }, { status: 404 })
  }
  return NextResponse.json({ tracking, orderId })
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  let body: AddTrackingEventBody
  try {
    body = (await request.json()) as AddTrackingEventBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.orderId) return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }, { status: 400 })
  if (!body.type) return NextResponse.json({ error: { code: 'missing_type', message: 'type is required', param: 'type' } }, { status: 400 })
  if (!body.status) return NextResponse.json({ error: { code: 'missing_status', message: 'status is required', param: 'status' } }, { status: 400 })
  if (!body.title) return NextResponse.json({ error: { code: 'missing_title', message: 'title is required', param: 'title' } }, { status: 400 })

  const validTypes = new Set(['order_placed', 'order_confirmed', 'payment_captured', 'preparing', 'ready_to_ship', 'shipped', 'in_transit', 'out_for_delivery', 'delivery_attempted', 'delivered', 'delivery_exception', 'picked_up', 'returned_to_sender', 'cancelled', 'on_hold', 'returned', 'refunded', 'note', 'custom'])
  if (!validTypes.has(body.type)) {
    return NextResponse.json({ error: { code: 'invalid_type', message: `Unknown event type '${body.type}'`, param: 'type' } }, { status: 400 })
  }

  const validStatuses = new Set(['pending', 'confirmed', 'processing', 'partially_shipped', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'on_hold', 'returned', 'refunded'])
  if (!validStatuses.has(body.status)) {
    return NextResponse.json({ error: { code: 'invalid_status', message: `Unknown status '${body.status}'`, param: 'status' } }, { status: 400 })
  }

  const r = addTrackingEvent(store, {
    orderId: body.orderId,
    ...(body.orderNumber !== undefined ? { orderNumber: body.orderNumber } : { orderNumber: body.orderId }),
    type: body.type as TrackingEventType,
    status: body.status as OrderTrackingStatus,
    title: body.title,
    ...(body.description !== undefined ? { description: body.description } : {}),
    ...(body.location !== undefined ? { location: body.location } : {}),
    ...(body.occurredAt !== undefined ? { occurredAt: body.occurredAt } : {}),
    ...(body.source !== undefined ? { source: body.source as TrackingEventSource } : {}),
    ...(body.actorId !== undefined ? { actorId: body.actorId } : {}),
    ...(body.actorName !== undefined ? { actorName: body.actorName } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  } as CreateTrackingEventInput)
  if (!r.ok) {
    const statusCode = r.error?.code === 'invalid_state_transition' ? 409 : 400
    return NextResponse.json({ error: r.error }, { status: statusCode })
  }
  return NextResponse.json({ event: r.data, orderId: body.orderId }, { status: 201 })
}
