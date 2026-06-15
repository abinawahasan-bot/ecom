import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { deactivateSegment, deleteSegment, getSegment, refreshSegmentMemberCount, updateSegment } from '@/lib/recommendation/segment-service'
import type { UpdateSegmentInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { id } = await params
  const refresh = new URL(req.url).searchParams.get('refresh') === 'true'
  if (refresh) refreshSegmentMemberCount(store, id)
  try {
    const segment = getSegment(store, id)
    return NextResponse.json({ segment })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { id } = await params
    const body = (await req.json()) as UpdateSegmentInput
    const segment = updateSegment(store, id, body)
    return NextResponse.json({ segment })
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
    const hard = url.searchParams.get('hard') === 'true'
    if (hard) {
      deleteSegment(store, id)
      return NextResponse.json({ deleted: true })
    }
    const segment = deactivateSegment(store, id)
    return NextResponse.json({ segment })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
