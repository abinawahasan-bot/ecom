import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { discontinueCatalogProduct, reactivateCatalogProduct, updateCatalogProduct } from '@/lib/recommendation/catalog-service'
import { getProductBySku } from '@/lib/recommendation/recommendation-store'
import type { UpdateProductCatalogInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { id } = await params
  const product = getProductBySku(store, id)
  if (!product) return NextResponse.json({ error: { code: 'not_found', message: 'Product not found', statusCode: 404 } }, { status: 404 })
  return NextResponse.json({ product })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const body = (await req.json()) as UpdateProductCatalogInput
    const product = updateCatalogProduct(store, id, body)
    return NextResponse.json({ product })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const url = new URL(req.url)
    const reactivate = url.searchParams.get('reactivate') === 'true'
    const product = reactivate ? reactivateCatalogProduct(store, id) : discontinueCatalogProduct(store, id)
    return NextResponse.json({ product })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
