import { NextRequest, NextResponse } from 'next/server'
import { NotFoundError, normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import { getAccountByCustomerId, listTransactionsByCustomer, listRedemptionsByCustomer } from '@/lib/loyalty/loyalty-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { customerId: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const account = getAccountByCustomerId(store, params.customerId)
    if (!account) throw new NotFoundError('LoyaltyAccount', params.customerId)
    const transactions = listTransactionsByCustomer(store, params.customerId).slice(0, 20)
    const redemptions = listRedemptionsByCustomer(store, params.customerId).slice(0, 20)
    return NextResponse.json({ account, recentTransactions: transactions, recentRedemptions: redemptions })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
