import { NextRequest, NextResponse } from 'next/server'
import { demoRegister } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, firstName, lastName, locale, region, currency } = body
    if (!email || !password) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Email and password are required' } }, { status: 400 })
    }
    const result = demoRegister({ email, password, firstName, lastName, locale, region, currency })
    if (!result) {
      return NextResponse.json({ error: { code: 'email_exists', message: 'An account with this email already exists' } }, { status: 409 })
    }
    return NextResponse.json(result.tokens)
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
