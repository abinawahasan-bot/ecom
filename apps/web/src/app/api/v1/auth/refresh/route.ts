import { NextRequest, NextResponse } from 'next/server'
import { demoRefreshToken } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { refreshToken } = body
    if (!refreshToken) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Refresh token is required' } }, { status: 400 })
    }
    const tokens = demoRefreshToken(refreshToken)
    if (!tokens) {
      return NextResponse.json({ error: { code: 'invalid_token', message: 'Invalid or expired refresh token' } }, { status: 401 })
    }
    return NextResponse.json(tokens)
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
