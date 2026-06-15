import { NextRequest, NextResponse } from 'next/server'
import { getReportsStore } from '@/lib/reports/reports-route-store'
import { cancelRun, completeRun, failRun, getRun, transitionRun } from '@/lib/reports/reports-service'
import { ReportsError } from '@/lib/reports/reports-errors'

function errorResponse(e: unknown) {
  if (e instanceof ReportsError) return NextResponse.json({ error: e.message, code: e.code, field: e.field }, { status: e.code === 'REPORT_NOT_FOUND' ? 404 : 400 })
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET(_req: NextRequest, { params }: { params: { runId: string } }) {
  try {
    const store = getReportsStore()
    const r = getRun(store, params.runId)
    if (!r) return NextResponse.json({ error: 'Run not found' }, { status: 404 })
    return NextResponse.json(r)
  } catch (e) { return errorResponse(e) }
}

export async function PATCH(req: NextRequest, { params }: { params: { runId: string } }) {
  try {
    const store = getReportsStore()
    const body = (await req.json()) as { action: 'start' | 'complete' | 'fail' | 'cancel'; rowCount?: number; bytes?: number; errorMessage?: string }
    let r
    if (body.action === 'start') r = transitionRun(store, params.runId, 'running')
    else if (body.action === 'complete') r = completeRun(store, params.runId, body.rowCount ?? 0, body.bytes ?? 0)
    else if (body.action === 'fail') r = failRun(store, params.runId, body.errorMessage ?? 'unknown')
    else if (body.action === 'cancel') r = cancelRun(store, params.runId)
    else return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    return NextResponse.json(r)
  } catch (e) { return errorResponse(e) }
}
