import { NextRequest, NextResponse } from 'next/server'
import { demoLogin } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body
    if (!email || !password) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Email and password are required' } }, { status: 400 })
    }
    const result = demoLogin(email, password)
    if (!result) {
      return NextResponse.json({ error: { code: 'invalid_credentials', message: 'Invalid email or password' } }, { status: 401 })
    }
    return NextResponse.json(result.tokens)
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
