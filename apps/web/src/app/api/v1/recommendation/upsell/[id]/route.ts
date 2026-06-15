import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { deactivateUpsell, getUpsell, updateUpsellSuggestion } from '@/lib/recommendation/upsell-service'
import type { UpdateUpsellInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { id } = await params
  try {
    const suggestion = getUpsell(store, id)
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
    const body = (await req.json()) as UpdateUpsellInput
    const suggestion = updateUpsellSuggestion(store, id, body)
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
    const suggestion = deactivateUpsell(store, id)
    return NextResponse.json({ suggestion })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
