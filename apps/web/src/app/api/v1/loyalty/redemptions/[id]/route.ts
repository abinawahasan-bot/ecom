import { NextRequest, NextResponse } from 'next/server'
import { NotFoundError, getRedemption, normalizeLoyaltyError, transitionRedemption } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import type { TransitionRedemptionInput } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const redemption = getRedemption(store, params.id)
    return NextResponse.json({ redemption })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    if (!store.redemptions.has(params.id)) throw new NotFoundError('RewardRedemption', params.id)
    const body = (await req.json()) as TransitionRedemptionInput
    if (!body.status) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'status is required', param: 'status' } }, { status: 400 })
    }
    const redemption = transitionRedemption(store, params.id, body)
    return NextResponse.json({ redemption })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
