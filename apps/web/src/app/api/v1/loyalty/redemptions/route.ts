import { NextRequest, NextResponse } from 'next/server'
import { normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import { redeemReward } from '@/lib/loyalty/redemption-service'
import { listAllRedemptions, listRedemptionsByAccount, listRedemptionsByCustomer } from '@/lib/loyalty/loyalty-store'
import type { RedeemRewardInput } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getLoyaltyRouteStore()
  const accountId = req.nextUrl.searchParams.get('accountId') ?? undefined
  const customerId = req.nextUrl.searchParams.get('customerId') ?? undefined
  const status = req.nextUrl.searchParams.get('status') ?? undefined
  let rxs
  if (accountId) rxs = listRedemptionsByAccount(store, accountId)
  else if (customerId) rxs = listRedemptionsByCustomer(store, customerId)
  else rxs = listAllRedemptions(store)
  if (status) rxs = rxs.filter((r) => r.status === status)
  return NextResponse.json({ redemptions: rxs, total: rxs.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const body = (await req.json()) as RedeemRewardInput
    if (!body.accountId) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'accountId is required', param: 'accountId' } }, { status: 400 })
    }
    if (!body.rewardId) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'rewardId is required', param: 'rewardId' } }, { status: 400 })
    }
    const redemption = redeemReward(store, body)
    return NextResponse.json({ redemption }, { status: 201 })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
