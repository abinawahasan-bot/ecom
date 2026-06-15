import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { listShipmentsByOrderId } from '@/lib/fulfillment/fulfillment-store'
import { createShipment } from '@/lib/fulfillment/shipment-service'
import type { Carrier, CreateShipmentInput, Currency } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateShipmentBody {
  orderId?: string
  orderNumber?: string
  carrier?: string
  carrierService?: string
  trackingNumber?: string
  origin?: { name: string; company?: string; street1: string; street2?: string; city: string; region: string; postalCode: string; countryCode: string; phone?: string; email?: string; notes?: string }
  destination?: { name: string; company?: string; street1: string; street2?: string; city: string; region: string; postalCode: string; countryCode: string; phone?: string; email?: string; notes?: string }
  items?: Array<{ productId: string; variantId: string; sku?: string; name: string; quantity: number; unitPrice: number; totalPrice: number; weightGrams?: number }>
  weightGrams?: number
  dimensions?: { lengthCm: number; widthCm: number; heightCm: number }
  declaredValue?: number
  insuranceAmount?: number
  shippingCost?: number
  currency?: string
  estimatedPickupAt?: string
  estimatedDeliveryAt?: string
  serviceLevel?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  let body: CreateShipmentBody
  try {
    body = (await request.json()) as CreateShipmentBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.orderId) return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }, { status: 400 })
  if (!body.carrier) return NextResponse.json({ error: { code: 'missing_carrier', message: 'carrier is required', param: 'carrier' } }, { status: 400 })
  if (!body.origin) return NextResponse.json({ error: { code: 'missing_origin', message: 'origin is required', param: 'origin' } }, { status: 400 })
  if (!body.destination) return NextResponse.json({ error: { code: 'missing_destination', message: 'destination is required', param: 'destination' } }, { status: 400 })
  if (!Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: { code: 'missing_items', message: 'items is required', param: 'items' } }, { status: 400 })
  if (typeof body.shippingCost !== 'number') return NextResponse.json({ error: { code: 'missing_shipping_cost', message: 'shippingCost is required', param: 'shippingCost' } }, { status: 400 })
  if (!body.currency) return NextResponse.json({ error: { code: 'missing_currency', message: 'currency is required', param: 'currency' } }, { status: 400 })

  const r = createShipment(store, {
    orderId: body.orderId,
    orderNumber: body.orderNumber ?? body.orderId,
    carrier: body.carrier as Carrier,
    ...(body.carrierService !== undefined ? { carrierService: body.carrierService } : {}),
    ...(body.trackingNumber !== undefined ? { trackingNumber: body.trackingNumber } : {}),
    origin: body.origin as CreateShipmentInput['origin'],
    destination: body.destination as CreateShipmentInput['destination'],
    items: body.items as CreateShipmentInput['items'],
    ...(body.weightGrams !== undefined ? { weightGrams: body.weightGrams } : {}),
    ...(body.dimensions !== undefined ? { dimensions: body.dimensions } : {}),
    ...(body.declaredValue !== undefined ? { declaredValue: body.declaredValue } : {}),
    ...(body.insuranceAmount !== undefined ? { insuranceAmount: body.insuranceAmount } : {}),
    shippingCost: body.shippingCost,
    currency: body.currency as Currency,
    ...(body.estimatedPickupAt !== undefined ? { estimatedPickupAt: body.estimatedPickupAt } : {}),
    ...(body.estimatedDeliveryAt !== undefined ? { estimatedDeliveryAt: body.estimatedDeliveryAt } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  } as CreateShipmentInput)
  if (!r.ok) {
    const statusCode = r.error?.code === 'not_found' ? 404 : 400
    return NextResponse.json({ error: r.error }, { status: statusCode })
  }
  return NextResponse.json({ shipment: r.data, shipmentId: r.data?.id }, { status: 201 })
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  const orderId = request.nextUrl.searchParams.get('orderId')
  if (orderId) {
    const shipments = listShipmentsByOrderId(store, orderId)
    return NextResponse.json({ shipments, orderId })
  }
  return NextResponse.json({ shipments: Array.from(store.shipments.values()) })
}
