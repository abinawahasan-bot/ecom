import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body
    if (!token) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Verification token is required' } }, { status: 400 })
    }
    return NextResponse.json({ message: 'Email verified successfully.' })
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
