import { NextRequest, NextResponse } from 'next/server'
import { demoGetUserByToken, demoUpdatePassword } from '@/lib/auth/demo-store'

export async function POST(request: NextRequest) {
  try {
    const auth = request.headers.get('authorization')
    if (!auth || !auth.startsWith('Bearer ')) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Missing or invalid authorization header' } }, { status: 401 })
    }
    const token = auth.slice(7)
    const user = demoGetUserByToken(token)
    if (!user) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Invalid or expired token' } }, { status: 401 })
    }
    const body = await request.json()
    const { currentPassword, newPassword } = body
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Current password and new password are required' } }, { status: 400 })
    }
    if (!demoUpdatePassword(user.id, currentPassword, newPassword)) {
      return NextResponse.json({ error: { code: 'invalid_password', message: 'Current password is incorrect' } }, { status: 400 })
    }
    return NextResponse.json({ message: 'Password changed successfully.' })
  } catch {
    return NextResponse.json({ error: { code: 'invalid_request', message: 'Invalid request body' } }, { status: 400 })
  }
}
