import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { getInvoice, payInvoice, transitionInvoice } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { Money } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'FINANCE_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const i = getInvoice(store, params.id)
    if (!i) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(i)
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as { action: 'transition' | 'pay'; status?: 'draft' | 'open' | 'paid' | 'partially_paid' | 'overdue' | 'void' | 'uncollectible' | 'written_off'; amount?: Money }
    if (body.action === 'transition' && body.status) return NextResponse.json(transitionInvoice(store, params.id, body.status))
    if (body.action === 'pay' && body.amount) return NextResponse.json(payInvoice(store, params.id, body.amount))
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  } catch (e) { return errorResponse(e) }
}
