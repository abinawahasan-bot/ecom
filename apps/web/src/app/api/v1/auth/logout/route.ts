import { NextRequest, NextResponse } from 'next/server'
import { demoLogout } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const refreshToken = body?.refreshToken ?? ''
    const auth = request.headers.get('authorization')
    const accessToken = auth?.startsWith('Bearer ') ? auth.slice(7) : ''
    demoLogout(accessToken, refreshToken)
    return NextResponse.json({ message: 'Logged out successfully' })
  } catch {
    return NextResponse.json({ message: 'Logged out successfully' })
  }
}
