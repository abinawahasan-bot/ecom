import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { createCatalogProduct, listActiveProductsInCatalog, searchCatalog } from '@/lib/recommendation/catalog-service'
import type { CreateProductCatalogInput, ProductCategory } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
  const query = req.nextUrl.searchParams.get('q') ?? ''
  const category = req.nextUrl.searchParams.get('category') as ProductCategory | null
  const list = query.length > 0 || category !== null
    ? searchCatalog(store, query, category ?? undefined)
    : listActiveProductsInCatalog(store)
  const filtered = includeInactive ? list : list.filter((p) => p.active)
  return NextResponse.json({ products: filtered, total: filtered.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as CreateProductCatalogInput
    const product = createCatalogProduct(store, body)
    return NextResponse.json({ product }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
