import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { createTransaction, getFinanceStats, listAllTransactions } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { CreateTransactionInput } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'FINANCE_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    let items = listAllTransactions(store)
    if (status) items = items.filter((t) => t.status === status)
    if (type) items = items.filter((t) => t.type === type)
    return NextResponse.json({ total: items.length, items, stats: getFinanceStats(store) })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as CreateTransactionInput
    const t = createTransaction(store, body)
    return NextResponse.json(t, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
