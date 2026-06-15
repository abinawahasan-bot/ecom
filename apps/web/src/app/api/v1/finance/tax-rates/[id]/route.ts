import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { deleteTaxRate, getTaxRate, updateTaxRate } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'
import type { UpdateTaxRateInput } from '@/lib/finance/finance-types'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'FINANCE_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const t = getTaxRate(store, params.id)
    if (!t) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(t)
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    const body = (await req.json()) as UpdateTaxRateInput
    return NextResponse.json(updateTaxRate(store, params.id, body))
  } catch (e) { return errorResponse(e) }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getFinanceStore()
    deleteTaxRate(store, params.id)
    return NextResponse.json({ ok: true })
  } catch (e) { return errorResponse(e) }
}
