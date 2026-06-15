import { NextRequest, NextResponse } from 'next/server'
import { getFinanceStore } from '@/lib/finance/finance-route-store'
import { getFinanceStats } from '@/lib/finance/finance-service'
import { FinanceError } from '@/lib/finance/finance-errors'

function errorResponse(e: unknown) {
  if (e instanceof FinanceError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest) {
  try {
    const store = getFinanceStore()
    return NextResponse.json(getFinanceStats(store))
  } catch (e) { return errorResponse(e) }
}
