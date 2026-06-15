import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    console.log(`[event] ${new Date().toISOString()} ${body.name ?? 'unknown'} ${JSON.stringify(body.properties ?? {}).slice(0, 500)}`)
    return NextResponse.json({ ok: true, receivedAt: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }
}
