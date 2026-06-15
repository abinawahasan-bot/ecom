import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { failTransaction, getTransaction, transitionTransaction } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'FINANCE_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const t = getTransaction(store, params.id)
    if (!t) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(t)
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as { action: 'capture' | 'settle' | 'fail' | 'void' | 'transition'; status?: 'pending' | 'authorized' | 'captured' | 'settled' | 'refunded' | 'partially_refunded' | 'voided' | 'failed' | 'disputed' | 'chargeback'; failureReason?: string }
    let t
    if (body.action === 'capture') t = transitionTransaction(store, params.id, 'captured')
    else if (body.action === 'settle') t = transitionTransaction(store, params.id, 'settled')
    else if (body.action === 'void') t = transitionTransaction(store, params.id, 'voided')
    else if (body.action === 'fail') t = failTransaction(store, params.id, body.failureReason ?? 'unknown')
    else if (body.action === 'transition' && body.status) t = transitionTransaction(store, params.id, body.status)
    else return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    return NextResponse.json(t)
  } catch (e) { return errorResponse(e) }
}
