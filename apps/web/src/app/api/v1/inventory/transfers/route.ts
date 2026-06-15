import { NextRequest, NextResponse } from 'next/server'
import { createStockTransfer, listAllTransfers, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { CreateStockTransferInput, StockTransferStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const status = req.nextUrl.searchParams.get('status') as StockTransferStatus | null
    const transfers = listAllTransfers(store).filter((t) => !status || t.status === status)
    return NextResponse.json({ transfers, total: transfers.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const body = (await req.json()) as CreateStockTransferInput
    const transfer = createStockTransfer(store, body)
    return NextResponse.json({ transfer }, { status: 201 })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
