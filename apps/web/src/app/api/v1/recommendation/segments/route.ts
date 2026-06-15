import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { createSegment, listActiveSegments, listAllSegments, refreshAllSegmentMemberCounts } from '@/lib/recommendation/segment-service'
import type { CreateSegmentInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
  const refresh = req.nextUrl.searchParams.get('refresh') === 'true'
  if (refresh) refreshAllSegmentMemberCounts(store)
  const list = includeInactive ? listAllSegments(store) : listActiveSegments(store)
  return NextResponse.json({ segments: list, total: list.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as CreateSegmentInput
    const segment = createSegment(store, body)
    return NextResponse.json({ segment }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
