import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { getOrderTracking, listTrackingEvents } from '@/lib/fulfillment/tracking-service'
import { listTrackingByOrderId } from '@/lib/fulfillment/fulfillment-store'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: NextRequest, ctx: { params: Promise<{ orderId: string }> }): Promise<NextResponse> {
  const store = getStore()
  const { orderId } = await ctx.params
  if (!orderId) {
    return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required' } }, { status: 400 })
  }
  const tracking = getOrderTracking(store, orderId)
  if (!tracking) {
    const list = listTrackingByOrderId(store, orderId)
    if (list.length === 0) {
      return NextResponse.json({ error: { code: 'not_found', message: `tracking for order '${orderId}' was not found` } }, { status: 404 })
    }
    return NextResponse.json({ tracking: list[0], orderId })
  }
  const events = listTrackingEvents(tracking)
  return NextResponse.json({ tracking, events, orderId })
}
