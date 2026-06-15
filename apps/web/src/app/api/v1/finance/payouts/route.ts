import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { createPayout, listAllPayouts } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { CreatePayoutInput } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    let items = listAllPayouts(store)
    if (status) items = items.filter((p) => p.status === status)
    return NextResponse.json({ total: items.length, items })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as CreatePayoutInput
    const p = createPayout(store, body)
    return NextResponse.json(p, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
