import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { createTaxRate, listAllTaxRates } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { CreateTaxRateInput } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const { searchParams } = new URL(req.url)
    const active = searchParams.get('active')
    let items = listAllTaxRates(store)
    if (active === 'true') items = items.filter((t) => t.isActive)
    return NextResponse.json({ total: items.length, items })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as CreateTaxRateInput
    const t = createTaxRate(store, body)
    return NextResponse.json(t, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
