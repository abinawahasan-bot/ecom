import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { listReturnsByOrderId } from '@/lib/fulfillment/fulfillment-store'
import { createReturn } from '@/lib/fulfillment/return-service'
import type { CreateReturnInput, ReturnReason, ReturnShippingMethod } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateReturnBody {
  orderId?: string
  orderNumber?: string
  customerId?: string
  customerEmail?: string
  customerName?: string
  primaryReason?: string
  items?: Array<{
    productId: string
    variantId: string
    sku?: string
    name: string
    quantity: number
    unitPrice: number
    totalPrice: number
    reason: string
    reasonNote?: string
    condition: string
    photos?: string[]
  }>
  shippingMethod?: string
  customerNotes?: string
  returnPolicyDays?: number
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  let body: CreateReturnBody
  try {
    body = (await request.json()) as CreateReturnBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.orderId) return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }, { status: 400 })
  if (!body.customerId) return NextResponse.json({ error: { code: 'missing_customer_id', message: 'customerId is required', param: 'customerId' } }, { status: 400 })
  if (!body.customerEmail) return NextResponse.json({ error: { code: 'missing_customer_email', message: 'customerEmail is required', param: 'customerEmail' } }, { status: 400 })
  if (!body.primaryReason) return NextResponse.json({ error: { code: 'missing_reason', message: 'primaryReason is required', param: 'primaryReason' } }, { status: 400 })
  if (!Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: { code: 'missing_items', message: 'items is required', param: 'items' } }, { status: 400 })
  if (!body.shippingMethod) return NextResponse.json({ error: { code: 'missing_shipping_method', message: 'shippingMethod is required', param: 'shippingMethod' } }, { status: 400 })

  const r = createReturn(store, {
    orderId: body.orderId,
    orderNumber: body.orderNumber ?? body.orderId,
    customerId: body.customerId,
    customerEmail: body.customerEmail,
    ...(body.customerName !== undefined ? { customerName: body.customerName } : {}),
    primaryReason: body.primaryReason as ReturnReason,
    items: body.items as CreateReturnInput['items'],
    shippingMethod: body.shippingMethod as ReturnShippingMethod,
    ...(body.customerNotes !== undefined ? { customerNotes: body.customerNotes } : {}),
    ...(body.returnPolicyDays !== undefined ? { returnPolicyDays: body.returnPolicyDays } : {}),
  } as CreateReturnInput)
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: 400 })
  }
  return NextResponse.json({ return: r.data, returnId: r.data?.id, rmaNumber: r.data?.rmaNumber }, { status: 201 })
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  const orderId = request.nextUrl.searchParams.get('orderId')
  if (orderId) {
    return NextResponse.json({ returns: listReturnsByOrderId(store, orderId), orderId })
  }
  return NextResponse.json({ returns: Array.from(store.returns.values()) })
}
