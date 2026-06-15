import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const level = body.level ?? 'info'
    const message = String(body.message ?? '').slice(0, 2000)
    const ts = new Date().toISOString()
    if (typeof console[level as 'log'] === 'function') {
      console[level as 'log'](`[monitoring] ${ts} ${level} ${message}`)
    } else {
      console.log(`[monitoring] ${ts} ${level} ${message}`)
    }
    return NextResponse.json({ ok: true, id: body.id, receivedAt: ts })
  } catch (e) {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }
}
