import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { generateSnapshot, getRun } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function POST(req: NextRequest, { params }: { params: { runId: string } }) {
  try {
    const store = getReportsStore()
    const run = getRun(store, params.runId)
    if (!run) return NextResponse.json({ error: 'Run not found' }, { status: 404 })
    const body = (await req.json()) as { periodStart: string; periodEnd: string; rows: { dimension: string; values: Record<string, string | number | null>; metrics: Record<string, number>; date: string }[]; generatedBy: string; format: 'csv' | 'pdf' | 'xlsx' | 'json' | 'html' }
    const s = generateSnapshot(store, params.runId, body.periodStart, body.periodEnd, body.rows, body.generatedBy, body.format)
    return NextResponse.json(s, { status: 201 })
  } catch (e) { return errorResponse(e) }
}
