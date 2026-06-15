import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { listAllReports, scheduleReport, unscheduleReport } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'REPORT_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    return NextResponse.json({ reports: listAllReports(store).filter((r) => r.id === params.id || r.schedule) })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const body = (await req.json()) as { frequency: 'daily'; hourOfDay: number; timezone: string }
    const r = scheduleReport(store, params.id, body)
    return NextResponse.json(r)
  } catch (e) { return errorResponse(e) }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const r = unscheduleReport(store, params.id)
    return NextResponse.json(r)
  } catch (e) { return errorResponse(e) }
}
