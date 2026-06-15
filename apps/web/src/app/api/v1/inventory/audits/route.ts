import { NextRequest, NextResponse } from 'next/server'
import { createStockAudit, listAllAudits, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { CreateStockAuditInput, StockAuditStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const status = req.nextUrl.searchParams.get('status') as StockAuditStatus | null
    const audits = listAllAudits(store).filter((a) => !status || a.status === status)
    return NextResponse.json({ audits, total: audits.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const body = (await req.json()) as CreateStockAuditInput
    const audit = createStockAudit(store, body)
    return NextResponse.json({ audit }, { status: 201 })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
