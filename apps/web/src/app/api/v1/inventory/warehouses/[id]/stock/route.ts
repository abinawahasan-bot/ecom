import { NextRequest, NextResponse } from 'next/server'
import { listStockLevelsForWarehouse, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const { id } = await ctx.params
    const stockLevels = listStockLevelsForWarehouse(store, id)
    return NextResponse.json({ stockLevels, total: stockLevels.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
