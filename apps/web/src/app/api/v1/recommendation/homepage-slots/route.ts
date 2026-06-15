import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { createHomePageSlot, generatePersonalizedHomePage, listActiveHomePageSlots, listAllHomePageSlots } from '@/lib/recommendation/personalization-service'
import type { CreateHomePageSlotInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
  const preview = req.nextUrl.searchParams.get('preview') === 'true'
  const customerId = req.nextUrl.searchParams.get('customerId') ?? undefined
  const sessionId = req.nextUrl.searchParams.get('sessionId') ?? undefined
  if (preview) {
    const layout = generatePersonalizedHomePage(store, customerId, sessionId)
    return NextResponse.json({ layout })
  }
  const slots = includeInactive ? listAllHomePageSlots(store) : listActiveHomePageSlots(store)
  return NextResponse.json({ slots, total: slots.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const body = (await req.json()) as CreateHomePageSlotInput
    const slot = createHomePageSlot(store, body)
    return NextResponse.json({ slot }, { status: 201 })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
