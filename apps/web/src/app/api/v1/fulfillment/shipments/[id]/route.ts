import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { addShipmentEvent, getShipment, listShipmentEvents, updateShipmentCarrier } from '@/lib/fulfillment/shipment-service'
import type { CreateShipmentEventInput, ShipmentStatus, TrackingEventSource } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface UpdateShipmentBody {
  trackingNumber?: string
  carrierService?: string
  labelUrl?: string
  estimatedDeliveryAt?: string
}

interface AddShipmentEventBody {
  status?: string
  description?: string
  location?: string
  occurredAt?: string
  source?: string
  signedBy?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  const shipment = getShipment(store, id)
  if (!shipment) {
    return NextResponse.json({ error: { code: 'not_found', message: `shipment '${id}' was not found` } }, { status: 404 })
  }
  return NextResponse.json({ shipment, events: listShipmentEvents(shipment) })
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  let body: UpdateShipmentBody
  try {
    body = (await request.json()) as UpdateShipmentBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  const r = updateShipmentCarrier(store, id, body)
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: r.error?.code === 'not_found' ? 404 : 400 })
  }
  return NextResponse.json({ shipment: r.data })
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { id } = await ctx.params
  let body: AddShipmentEventBody
  try {
    body = (await request.json()) as AddShipmentEventBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.status) return NextResponse.json({ error: { code: 'missing_status', message: 'status is required', param: 'status' } }, { status: 400 })
  if (!body.description) return NextResponse.json({ error: { code: 'missing_description', message: 'description is required', param: 'description' } }, { status: 400 })

  const valid = new Set(['pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'delivery_exception', 'returned_to_sender', 'lost'])
  if (!valid.has(body.status)) {
    return NextResponse.json({ error: { code: 'invalid_status', message: `Unknown status '${body.status}'`, param: 'status' } }, { status: 400 })
  }

  const r = addShipmentEvent(store, id, {
    status: body.status as ShipmentStatus,
    description: body.description,
    ...(body.location !== undefined ? { location: body.location } : {}),
    ...(body.occurredAt !== undefined ? { occurredAt: body.occurredAt } : {}),
    ...(body.source !== undefined ? { source: body.source as TrackingEventSource } : {}),
    ...(body.signedBy !== undefined ? { signedBy: body.signedBy } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  } as CreateShipmentEventInput)
  if (!r.ok) {
    const statusCode = r.error?.code === 'not_found' ? 404 : r.error?.code === 'invalid_state_transition' ? 409 : 400
    return NextResponse.json({ error: r.error }, { status: statusCode })
  }
  return NextResponse.json({ event: r.data, shipmentId: id }, { status: 201 })
}
