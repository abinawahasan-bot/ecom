import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { generateRecommendations } from '@/lib/recommendation/recommendation-engine-service'
import type { RecommendationStrategy, RecommendationContext, RecommendationPlacement } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as {
      strategy: RecommendationStrategy
      context: RecommendationContext
      placement: RecommendationPlacement
      customerId?: string
      sessionId?: string
      sourceSku?: string
      maxItems?: number
    }
    const set = generateRecommendations(store, {
      strategy: body.strategy,
      context: body.context,
      placement: body.placement,
      ...(body.customerId !== undefined ? { customerId: body.customerId } : {}),
      ...(body.sessionId !== undefined ? { sessionId: body.sessionId } : {}),
      ...(body.sourceSku !== undefined ? { sourceSku: body.sourceSku } : {}),
      ...(body.maxItems !== undefined ? { maxItems: body.maxItems } : {}),
    })
    return NextResponse.json({ set }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
