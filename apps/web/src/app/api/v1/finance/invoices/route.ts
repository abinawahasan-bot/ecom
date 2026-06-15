import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { createInvoice, listAllInvoices } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { CreateInvoiceInput } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    let items = listAllInvoices(store)
    if (status) items = items.filter((i) => i.status === status)
    return NextResponse.json({ total: items.length, items })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as CreateInvoiceInput
    const i = createInvoice(store, body)
    return NextResponse.json(i, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
