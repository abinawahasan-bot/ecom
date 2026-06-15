import { NextRequest, NextResponse } from 'next/server'
import { createWarehouse, listAllWarehouses, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { CreateWarehouseInput, WarehouseStatus, WarehouseType } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const type = req.nextUrl.searchParams.get('type') as WarehouseType | null
    const status = req.nextUrl.searchParams.get('status') as WarehouseStatus | null
    const warehouses = listAllWarehouses(store).filter((w) => (!type || w.type === type) && (!status || w.status === status))
    return NextResponse.json({ warehouses, total: warehouses.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const body = (await req.json()) as CreateWarehouseInput
    const warehouse = createWarehouse(store, body)
    return NextResponse.json({ warehouse }, { status: 201 })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
