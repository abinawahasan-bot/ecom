import { NextRequest, NextResponse } from 'next/server'
import { NotFoundError, archiveReward as archiveRewardSvc, getReward, normalizeLoyaltyError, updateReward } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import type { UpdateRewardInput } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const reward = getReward(store, params.id)
    return NextResponse.json({ reward })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const body = (await req.json()) as UpdateRewardInput
    const reward = updateReward(store, params.id, body)
    return NextResponse.json({ reward })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    if (!store.rewards.has(params.id)) throw new NotFoundError('Reward', params.id)
    const reward = archiveRewardSvc(store, params.id)
    return NextResponse.json({ reward })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
