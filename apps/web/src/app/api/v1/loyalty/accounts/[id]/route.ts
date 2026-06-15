import { NextRequest, NextResponse } from 'next/server'
import { normalizeLoyaltyError, NotFoundError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import type { UpdateLoyaltyAccountInput } from '@/lib/loyalty'
import { listTransactionsByAccount } from '@/lib/loyalty/loyalty-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  const store = getLoyaltyRouteStore()
  const account = store.accounts.get(params.id)
  if (!account) {
    return NextResponse.json({ error: new NotFoundError('LoyaltyAccount', params.id).toJSON() }, { status: 404 })
  }
  const transactions = listTransactionsByAccount(store, account.id).slice(0, 20)
  return NextResponse.json({ account, recentTransactions: transactions })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const existing = store.accounts.get(params.id)
    if (!existing) throw new NotFoundError('LoyaltyAccount', params.id)
    const body = (await req.json()) as UpdateLoyaltyAccountInput
    const updated = {
      ...existing,
      ...(body.customerName !== undefined ? { customerName: body.customerName } : {}),
      ...(body.birthday !== undefined ? { birthday: body.birthday } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.active !== undefined ? { active: body.active } : {}),
      ...(body.optedInMarketing !== undefined ? { optedInMarketing: body.optedInMarketing } : {}),
      updatedAt: new Date().toISOString(),
    }
    store.accounts.set(updated.id, updated)
    return NextResponse.json({ account: updated })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
