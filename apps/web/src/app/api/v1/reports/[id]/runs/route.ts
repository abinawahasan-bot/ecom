import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { listAllRuns, runReport } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'REPORT_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const items = listAllRuns(store).filter((r) => r.reportId === params.id)
    return NextResponse.json({ total: items.length, items })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const body = (await req.json()) as { format: 'csv' | 'pdf' | 'xlsx' | 'json' | 'html' }
    const run = runReport(store, params.id, body.format)
    return NextResponse.json(run, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
