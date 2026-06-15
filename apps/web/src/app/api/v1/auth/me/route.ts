import { NextRequest, NextResponse } from 'next/server'
import { demoGetUserByToken } from '@/lib/auth/demo-store'

export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!auth || !auth.startsWith('Bearer ')) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Missing or invalid authorization header' } }, { status: 401 })
  }
  const token = auth.slice(7)
  const user = demoGetUserByToken(token)
  if (!user) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'Invalid or expired token' } }, { status: 401 })
  }
  return NextResponse.json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    emailVerified: user.emailVerified,
    locale: user.locale,
    region: user.region,
    currency: user.currency,
    roles: user.roles,
    permissions: user.permissions,
    identityProviders: user.identityProviders,
    loyaltyTier: user.loyaltyTier,
    createdAt: user.createdAt,
  })
}
