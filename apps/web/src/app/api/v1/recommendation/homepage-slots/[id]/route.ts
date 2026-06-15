import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { deactivateHomePageSlot, getHomePageSlot, previewHomePageSlot, updateHomePageSlot } from '@/lib/recommendation/personalization-service'
import type { UpdateHomePageSlotInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { id } = await params
  try {
    const slot = getHomePageSlot(store, id)
    return NextResponse.json({ slot })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const url = req.nextUrl
    if (url.searchParams.get('generate') === 'true') {
      const customerId = url.searchParams.get('customerId') ?? undefined
      const result = previewHomePageSlot(store, id, customerId)
      return NextResponse.json({ result })
    }
    const body = (await req.json()) as UpdateHomePageSlotInput
    const slot = updateHomePageSlot(store, id, body)
    return NextResponse.json({ slot })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const slot = deactivateHomePageSlot(store, id)
    return NextResponse.json({ slot })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
