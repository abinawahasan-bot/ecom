import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { createReport, getReportStats, listAllReports } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'
import type { CreateReportDefinitionInput } from '@/lib/reports/reports-types'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'REPORT_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(req: NextRequest) {
  try {
    const store = getReportsStore()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const category = searchParams.get('category')
    const search = searchParams.get('search')?.toLowerCase()
    let items = listAllReports(store)
    if (status) items = items.filter((r) => r.status === status)
    if (category) items = items.filter((r) => r.category === category)
    if (search) items = items.filter((r) => r.name.toLowerCase().includes(search))
    return NextResponse.json({ total: items.length, items, stats: getReportStats(store) })
  } catch (e) { return errorResponse(e) }
}

export async function POST(req: NextRequest) {
  try {
    const store = getReportsStore()
    const body = (await req.json()) as CreateReportDefinitionInput
    const r = createReport(store, body)
    return NextResponse.json(r, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
