import { NextRequest, NextResponse } from 'next/server'
import { evaluateAndTrigger, listActiveAlerts, listAllAlerts, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { AlertSeverity, AlertStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const status = req.nextUrl.searchParams.get('status') as AlertStatus | null
    const severity = req.nextUrl.searchParams.get('severity') as AlertSeverity | null
    const activeOnly = req.nextUrl.searchParams.get('active') === 'true'
    const alerts = activeOnly
      ? listActiveAlerts(store)
      : listAllAlerts(store).filter((a) => (!status || a.status === status) && (!severity || a.severity === severity))
    return NextResponse.json({ alerts, total: alerts.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const body = (await req.json()) as { skuId: string; warehouseId: string }
    const alert = evaluateAndTrigger(store, body.skuId, body.warehouseId)
    if (!alert) return NextResponse.json({ error: { code: 'INVENTORY_ERROR', message: 'No alert triggered', statusCode: 400 } }, { status: 400 })
    return NextResponse.json({ alert }, { status: 201 })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
