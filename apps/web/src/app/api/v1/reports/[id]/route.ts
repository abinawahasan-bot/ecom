import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { deleteReport, getReport, listRunsForReport, updateReport } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'
import type { UpdateReportDefinitionInput } from '@/lib/reports/reports-types'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'REPORT_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const r = getReport(store, params.id)
    if (!r) return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    return NextResponse.json({ ...r, runs: listRunsForReport(store, params.id) })
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    const body = (await req.json()) as UpdateReportDefinitionInput
    const r = updateReport(store, params.id, body)
    return NextResponse.json(r)
  } catch (e) { return errorResponse(e) }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getReportsStore()
    deleteReport(store, params.id)
    return NextResponse.json({ ok: true })
  } catch (e) { return errorResponse(e) }
}
