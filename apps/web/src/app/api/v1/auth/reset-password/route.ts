import { NextRequest, NextResponse } from 'next/server'
import { demoResetPassword } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, password } = body
    if (!token || !password) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Token and password are required' } }, { status: 400 })
    }
    if (!demoResetPassword(token, password)) {
      return NextResponse.json({ error: { code: 'invalid_token', message: 'Invalid or expired reset token' } }, { status: 400 })
    }
    return NextResponse.json({ message: 'Password has been reset successfully.' })
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
