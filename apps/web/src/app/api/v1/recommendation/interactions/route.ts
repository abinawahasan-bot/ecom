import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { bulkRecordInteractions, getRecentInteractions, recordInteraction } from '@/lib/recommendation/customer-profile-service'
import { listAllInteractions } from '@/lib/recommendation/recommendation-store'
import type { RecordInteractionInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const customerId = req.nextUrl.searchParams.get('customerId')
  const interactions = customerId
    ? getRecentInteractions(store, customerId, 1000)
    : listAllInteractions(store)
  return NextResponse.json({ interactions, total: interactions.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as RecordInteractionInput | RecordInteractionInput[]
    if (Array.isArray(body)) {
      const list = bulkRecordInteractions(store, body)
      return NextResponse.json({ interactions: list, total: list.length }, { status: 201 })
    }
    const interaction = recordInteraction(store, body)
    return NextResponse.json({ interaction }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
