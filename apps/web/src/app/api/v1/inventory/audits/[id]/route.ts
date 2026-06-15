import { NextRequest, NextResponse } from 'next/server'
import { getAudit, normalizeInventoryError, transitionAudit } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { StockAuditStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const a = getAudit(store, id)
    if (!a) return NextResponse.json({ error: { code: 'not_found', message: 'Audit not found', statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ audit: a })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const body = (await req.json()) as { action: 'start' | 'complete' | 'cancel' | 'hold'; status?: StockAuditStatus; by?: string }
    const target: StockAuditStatus = body.status ?? (body.action === 'start' ? 'in_progress' : body.action === 'complete' ? 'completed' : body.action === 'cancel' ? 'cancelled' : 'on_hold')
    const a = transitionAudit(store, id, target, body.by ?? 'system')
    return NextResponse.json({ audit: a })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
