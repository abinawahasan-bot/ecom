import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    console.log(`[pageview] ${new Date().toISOString()} ${body.url ?? '/'} ${body.title ?? ''}`)
    return NextResponse.json({ ok: true, receivedAt: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }
}
