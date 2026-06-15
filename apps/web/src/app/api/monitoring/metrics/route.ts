import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = String(body.name ?? 'unknown').slice(0, 200)
    const value = Number(body.value ?? 0)
    const unit = String(body.unit ?? 'count').slice(0, 50)
    console.log(`[metric] ${new Date().toISOString()} ${name}=${value}${unit}`)
    return NextResponse.json({ ok: true, receivedAt: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }
}
