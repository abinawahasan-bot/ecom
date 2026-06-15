import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { getReportStats } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest) {
  try {
    const store = getReportsStore()
    return NextResponse.json(getReportStats(store))
  } catch (e) { return errorResponse(e) }
}
