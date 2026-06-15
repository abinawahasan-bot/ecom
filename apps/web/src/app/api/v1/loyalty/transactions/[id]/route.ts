import { NextRequest, NextResponse } from 'next/server'
import { NotFoundError, normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const tx = store.transactions.get(params.id)
    if (!tx) throw new NotFoundError('PointsTransaction', params.id)
    return NextResponse.json({ transaction: tx })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
