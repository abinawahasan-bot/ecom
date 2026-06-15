import { NextRequest, NextResponse } from 'next/server'
import { normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import {
  listAllTransactions,
  listTransactionsByAccount,
  listTransactionsByCustomer,
} from '@/lib/loyalty/loyalty-store'
import { adjustPoints, earnPoints } from '@/lib/loyalty/points-service'
import type { CreatePointsTransactionInput } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getLoyaltyRouteStore()
  const accountId = req.nextUrl.searchParams.get('accountId') ?? undefined
  const customerId = req.nextUrl.searchParams.get('customerId') ?? undefined
  let txs
  if (accountId) txs = listTransactionsByAccount(store, accountId)
  else if (customerId) txs = listTransactionsByCustomer(store, customerId)
  else txs = listAllTransactions(store)
  return NextResponse.json({ transactions: txs, total: txs.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const body = (await req.json()) as CreatePointsTransactionInput & { amount: number }
    if (!body.accountId) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'accountId is required', param: 'accountId' } }, { status: 400 })
    }
    if (typeof body.amount !== 'number') {
      return NextResponse.json({ error: { code: 'validation_error', message: 'amount is required', param: 'amount' } }, { status: 400 })
    }
    let result
    if (body.type === 'adjust') {
      result = adjustPoints(store, { ...body, amount: body.amount })
    } else {
      result = earnPoints(store, { ...body, amount: Math.abs(body.amount) })
    }
    return NextResponse.json({ transaction: result.transaction, account: result.account, upgradedTier: 'upgradedTier' in result ? result.upgradedTier : null }, { status: 201 })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
