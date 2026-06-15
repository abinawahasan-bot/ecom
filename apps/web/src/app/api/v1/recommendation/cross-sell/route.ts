import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { createCrossSellSuggestion, listActiveCrossSell, listAllCrossSell, suggestCrossSellForSku } from '@/lib/recommendation/cross-sell-service'
import type { CreateCrossSellInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
  const sourceSku = req.nextUrl.searchParams.get('sourceSku')
  const suggestions = sourceSku !== null
    ? suggestCrossSellForSku(store, sourceSku, 20)
    : (includeInactive ? listAllCrossSell(store) : listActiveCrossSell(store))
  return NextResponse.json({ suggestions, total: suggestions.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as CreateCrossSellInput
    const suggestion = createCrossSellSuggestion(store, body)
    return NextResponse.json({ suggestion }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
