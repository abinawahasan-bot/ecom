import { NextRequest, NextResponse } from 'next/server'
import { getTransfer, normalizeInventoryError, transitionTransfer } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { StockTransferStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const t = getTransfer(store, id)
    if (!t) return NextResponse.json({ error: { code: 'not_found', message: 'Transfer not found', statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ transfer: t })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const body = (await req.json()) as { status: StockTransferStatus; by?: string }
    const t = transitionTransfer(store, id, body.status, body.by)
    return NextResponse.json({ transfer: t })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
