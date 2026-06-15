import { NextRequest, NextResponse } from 'next/server'
import { createSku, listAllSkus, normalizeInventoryError } from '@/lib/inventory'
import { getInventoryRouteStore } from '@/lib/inventory/inventory-route-store'
import type { CreateSkuInput, SkuStatus } from '@/lib/inventory'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const status = req.nextUrl.searchParams.get('status') as SkuStatus | null
    const skus = listAllSkus(store).filter((s) => !status || s.status === status)
    return NextResponse.json({ skus, total: skus.length })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getInventoryRouteStore()
    const body = (await req.json()) as CreateSkuInput
    const sku = createSku(store, body)
    return NextResponse.json({ sku }, { status: 201 })
  } catch (err) {
    const e = normalizeInventoryError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
