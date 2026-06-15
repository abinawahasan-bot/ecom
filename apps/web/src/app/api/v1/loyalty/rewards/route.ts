import { NextRequest, NextResponse } from 'next/server'
import { normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import { createReward, listCatalog } from '@/lib/loyalty/reward-service'
import type { CreateRewardInput } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getLoyaltyRouteStore()
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
  const rewards = listCatalog(store, includeInactive)
  return NextResponse.json({ rewards, total: rewards.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const body = (await req.json()) as CreateRewardInput
    const reward = createReward(store, body)
    return NextResponse.json({ reward }, { status: 201 })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
