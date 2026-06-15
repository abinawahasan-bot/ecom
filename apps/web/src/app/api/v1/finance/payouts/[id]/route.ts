import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { getPayout, transitionPayout } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'FINANCE_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const p = getPayout(store, params.id)
    if (!p) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(p)
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as { status: 'pending' | 'in_transit' | 'paid' | 'failed' | 'returned' | 'cancelled' }
    return NextResponse.json(transitionPayout(store, params.id, body.status))
  } catch (e) { return errorResponse(e) }
}
