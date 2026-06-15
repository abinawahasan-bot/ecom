import { NextRequest, NextResponse } from 'next/server'
import { acknowledgeAlert, dispatchChannelForAlert, getAlert, ignoreAlert, markAlertOrdered, normalizeInventoryError, resolveAlert } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { AlertChannel, ResolveAlertInput } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const alert = getAlert(store, id)
    if (!alert) return NextResponse.json({ error: { code: 'not_found', message: 'Alert not found', statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ alert })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const body = (await req.json()) as { action: 'acknowledge' | 'ordered' | 'resolved' | 'ignored' | 'dispatch'; by?: string; orderedQuantity?: number; orderReference?: string; resolutionNotes?: string; reason?: string; channel?: AlertChannel }
    let alert
    if (body.action === 'acknowledge') alert = acknowledgeAlert(store, id, body.by ?? 'system')
    else if (body.action === 'ordered') alert = markAlertOrdered(store, id, body.orderedQuantity ?? 1, body.orderReference ?? 'unknown')
    else if (body.action === 'resolved') {
      const input: ResolveAlertInput = { resolutionNotes: body.resolutionNotes ?? 'Resolved' }
      alert = resolveAlert(store, id, input, body.by ?? 'system')
    } else if (body.action === 'ignored') alert = ignoreAlert(store, id, body.reason ?? 'no reason', body.by ?? 'system')
    else if (body.action === 'dispatch') alert = dispatchChannelForAlert(store, id, body.channel ?? 'email')
    else return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'unknown action', param: 'action', statusCode: 400 } }, { status: 400 })
    return NextResponse.json({ alert })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
