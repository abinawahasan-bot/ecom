import { NextRequest, NextResponse } from 'next/server'
import { isValidFulfillmentStatus, isValidPaymentStatus, isValidStatus } from '@/lib/orders/orders-helpers'
import { createOrder, listAllOrders } from '@/lib/orders/orders-service'
import { normalizeOrdersError } from '@/lib/orders/orders-errors'
import { ORDERS_CONFIG } from '@/lib/orders/orders-config'
import { getOrdersRouteStore as getOrdersStore } from '@/lib/orders/orders-route-store'
import type { OrderFulfillmentStatus, OrderPaymentStatus, OrderStatus } from '@/lib/orders/orders-types'

export async function GET(request: NextRequest) {
  try {
    const store = getOrdersStore()
    const status = request.nextUrl.searchParams.get('status') as OrderStatus | null
    const payment = request.nextUrl.searchParams.get('payment') as OrderPaymentStatus | null
    const fulfillment = request.nextUrl.searchParams.get('fulfillment') as OrderFulfillmentStatus | null
    const customer = request.nextUrl.searchParams.get('customer')
    let items = listAllOrders(store)
    if (status) {
      if (!isValidStatus(status)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid status' } }, { status: 400 })
      items = items.filter((o) => o.status === status)
    }
    if (payment) {
      if (!isValidPaymentStatus(payment)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid payment status' } }, { status: 400 })
      items = items.filter((o) => o.paymentStatus === payment)
    }
    if (fulfillment) {
      if (!isValidFulfillmentStatus(fulfillment)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid fulfillment status' } }, { status: 400 })
      items = items.filter((o) => o.fulfillmentStatus === fulfillment)
    }
    if (customer) items = items.filter((o) => o.customerEmail.toLowerCase() === customer.toLowerCase())
    return NextResponse.json({
      items: items.map((o) => ({ ...o, items: [...o.items], timeline: [...o.timeline], tags: [...o.tags] })),
      total: items.length,
      statuses: ORDERS_CONFIG.statuses,
      paymentStatuses: ORDERS_CONFIG.paymentStatuses,
      fulfillmentStatuses: ORDERS_CONFIG.fulfillmentStatuses,
    })
  } catch (e) {
    const err = normalizeOrdersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const store = getOrdersStore()
    const order = createOrder(store, {
      customerEmail: body?.customerEmail,
      customerName: body?.customerName,
      items: body?.items,
      shippingAddress: body?.shippingAddress,
      billingAddress: body?.billingAddress,
      notes: body?.notes,
      tags: body?.tags,
      currency: body?.currency,
    })
    return NextResponse.json({ item: { ...order, items: [...order.items], timeline: [...order.timeline], tags: [...order.tags] } }, { status: 201 })
  } catch (e) {
    const err = normalizeOrdersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
