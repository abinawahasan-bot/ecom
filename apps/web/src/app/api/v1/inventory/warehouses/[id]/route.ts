import { NextRequest, NextResponse } from 'next/server'
import { getWarehouse, normalizeInventoryError, setWarehouseStatus, updateWarehouse } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { UpdateWarehouseInput, WarehouseStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const w = getWarehouse(store, id)
    if (!w) return NextResponse.json({ error: { code: 'not_found', message: 'Warehouse not found', statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ warehouse: w })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const body = (await req.json()) as UpdateWarehouseInput
    const w = updateWarehouse(store, id, body)
    return NextResponse.json({ warehouse: w })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const body = (await req.json().catch(() => ({}))) as { status?: WarehouseStatus }
    const w = setWarehouseStatus(store, id, body.status ?? 'inactive')
    return NextResponse.json({ warehouse: w })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
