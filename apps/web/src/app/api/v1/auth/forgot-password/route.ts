import { NextRequest, NextResponse } from 'next/server'
import { demoGetUserByToken } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body
    if (!email) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Email is required' } }, { status: 400 })
    }
    return NextResponse.json({ message: 'If an account with that email exists, a password reset link has been sent.' })
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
