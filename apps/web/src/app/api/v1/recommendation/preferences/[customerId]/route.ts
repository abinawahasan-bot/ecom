import { NextRequest, NextResponse } from 'next/server'
import { normalizeRecommendationError } from '@/lib/recommendation'
import { getRecommendationRouteStore } from '@/lib/recommendation/recommendation-route-store'
import { getPreference, upsertPreference } from '@/lib/recommendation/customer-profile-service'
import type { UpsertPreferenceInput } from '@/lib/recommendation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ customerId: string }> }): Promise<NextResponse> {
  const store = getRecommendationRouteStore()
  const { customerId } = await params
  try {
    const preferences = getPreference(store, customerId)
    return NextResponse.json({ preferences })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ customerId: string }> }): Promise<NextResponse> {
  try {
    const store = getRecommendationRouteStore()
    const { customerId } = await params
    const body = (await req.json()) as Partial<Omit<UpsertPreferenceInput, 'customerId'>>
    const preferences = upsertPreference(store, { customerId, ...body })
    return NextResponse.json({ preferences })
  } catch (err) {
    const e = normalizeRecommendationError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
