import { NextRequest, NextResponse } from 'next/server'
import { getAnalyticsRouteStore } from '@/lib/analytics/analytics-route-store'
import { deleteChannel, deleteDevice, deleteFunnel, deleteKpi } from '@/lib/analytics/analytics-service'
import { getChannelById, getDeviceById, getFunnelById, getKpiById } from '@/lib/analytics/analytics-store'
import { normalizeAnalyticsError } from '@/lib/analytics/analytics-errors'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getAnalyticsRouteStore()
    const id = ctx.params.id
    const item = getKpiById(store, id) ?? getChannelById(store, id) ?? getDeviceById(store, id) ?? getFunnelById(store, id)
    if (!item) {
      return NextResponse.json({ error: { code: 'not_found', message: `Analytics record '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ item })
  } catch (err) {
    const e = normalizeAnalyticsError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getAnalyticsRouteStore()
    const id = ctx.params.id
    if (getKpiById(store, id)) deleteKpi(store, id)
    else if (getChannelById(store, id)) deleteChannel(store, id)
    else if (getDeviceById(store, id)) deleteDevice(store, id)
    else if (getFunnelById(store, id)) deleteFunnel(store, id)
    else return NextResponse.json({ error: { code: 'not_found', message: `Analytics record '${id}' not found`, statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeAnalyticsError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
