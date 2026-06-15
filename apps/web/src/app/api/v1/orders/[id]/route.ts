import { NextRequest, NextResponse } from 'next/server'
import { isValidFulfillmentStatus, isValidPaymentStatus, isValidStatus } from '@/lib/orders/orders-helpers'
import { addTimelineEvent, cancelOrder, confirmOrder, deliverOrder, deleteOrder, getOrderById, processOrder, refundOrder, returnOrder, shipOrder, updateFulfillmentStatus, updatePaymentStatus } from '@/lib/orders/orders-service'
import { normalizeOrdersError } from '@/lib/orders/orders-errors'
import { getOrdersRouteStore as getOrdersStore } from '@/lib/orders/orders-route-store'
import type { OrderFulfillmentStatus, OrderPaymentStatus } from '@/lib/orders/orders-types'

function shape(o: ReturnType<typeof getOrderById>) {
  if (!o) return null
  return { ...o, items: [...o.items], timeline: [...o.timeline], tags: [...o.tags] }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getOrdersStore()
    const o = getOrderById(store, params.id)
    if (!o) return NextResponse.json({ error: { code: 'not_found', message: 'Order not found' } }, { status: 404 })
    return NextResponse.json({ item: shape(o) })
  } catch (e) {
    const err = normalizeOrdersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const store = getOrdersStore()
    const action: string = body?.action
    const updated = (() => {
      switch (action) {
        case 'confirm': return confirmOrder(store, params.id)
        case 'process': return processOrder(store, params.id)
        case 'ship': return shipOrder(store, params.id)
        case 'deliver': return deliverOrder(store, params.id)
        case 'cancel': return cancelOrder(store, params.id)
        case 'refund': return refundOrder(store, params.id)
        case 'return': return returnOrder(store, params.id)
        case 'updatePayment': {
          const v = body?.paymentStatus as OrderPaymentStatus
          if (!isValidPaymentStatus(v)) throw new Error('Invalid payment status')
          return updatePaymentStatus(store, params.id, v)
        }
        case 'updateFulfillment': {
          const v = body?.fulfillmentStatus as OrderFulfillmentStatus
          if (!isValidFulfillmentStatus(v)) throw new Error('Invalid fulfillment status')
          return updateFulfillmentStatus(store, params.id, v)
        }
        case 'addTimeline': {
          const kind = body?.kind as 'note'
          if (!isValidStatus('pending') || !kind) throw new Error('Invalid kind')
          if (!body?.description) throw new Error('Missing description')
          return addTimelineEvent(store, params.id, kind, String(body.description), String(body.actor || 'system'))
        }
        default: throw new Error('Unknown action')
      }
    })()
    return NextResponse.json({ item: shape(updated) })
  } catch (e) {
    const err = normalizeOrdersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getOrdersStore()
    deleteOrder(store, params.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    const err = normalizeOrdersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
