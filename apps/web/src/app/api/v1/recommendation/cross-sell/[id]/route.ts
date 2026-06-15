import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { deactivateCrossSell, getCrossSell, updateCrossSellSuggestion } from '@/lib/recommendation/cross-sell-service'
import type { UpdateCrossSellInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { id } = await params
  try {
    const suggestion = getCrossSell(store, id)
    return NextResponse.json({ suggestion })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const body = (await req.json()) as UpdateCrossSellInput
    const suggestion = updateCrossSellSuggestion(store, id, body)
    return NextResponse.json({ suggestion })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const suggestion = deactivateCrossSell(store, id)
    return NextResponse.json({ suggestion })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
