import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const message = String(body.message ?? '').slice(0, 2000)
    console.error(`[error-report] ${new Date().toISOString()} ${body.source ?? 'unknown'} ${message}`)
    if (body.stack) {
      console.error(`[error-stack] ${String(body.stack).slice(0, 4000)}`)
    }
    return NextResponse.json({ ok: true, receivedAt: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }
}
