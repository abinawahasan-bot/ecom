import { randomBytes } from 'crypto'

interface DemoUser {
  id: string
  email: string
  password: string
  firstName: string | null
  lastName: string | null
  roles: string[]
  permissions: string[]
  locale: string
  region: string
  currency: string
  loyaltyTier: string | null
  emailVerified: boolean
  createdAt: string
  identityProviders: string[]
}

interface DemoSession {
  userId: string
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
  refreshTokenExpiresAt: string
  createdAt: string
}

const DEMO_USERS: DemoUser[] = [
  { id: 'usr_super_001', email: 'super@meridian.test', password: 'super', firstName: 'Super', lastName: 'Admin', roles: ['super_admin', 'admin', 'staff'], permissions: ['*:*'], locale: 'en-US', region: 'US', currency: 'USD', loyaltyTier: null, emailVerified: true, createdAt: '2025-01-01T00:00:00.000Z', identityProviders: [] },
  { id: 'usr_admin_001', email: 'admin@meridian.test', password: 'admin', firstName: 'Admin', lastName: 'User', roles: ['admin', 'staff'], permissions: ['products:*', 'orders:*', 'customers:*', 'analytics:read'], locale: 'en-US', region: 'US', currency: 'USD', loyaltyTier: null, emailVerified: true, createdAt: '2025-01-01T00:00:00.000Z', identityProviders: [] },
  { id: 'usr_mgr_001', email: 'manager@meridian.test', password: 'manager', firstName: 'Manager', lastName: 'User', roles: ['manager', 'staff'], permissions: ['products:read', 'products:write', 'orders:read'], locale: 'en-US', region: 'US', currency: 'USD', loyaltyTier: null, emailVerified: true, createdAt: '2025-01-01T00:00:00.000Z', identityProviders: [] },
  { id: 'usr_staff_001', email: 'staff@meridian.test', password: 'staff', firstName: 'Staff', lastName: 'User', roles: ['staff'], permissions: ['products:read', 'orders:read'], locale: 'en-US', region: 'US', currency: 'USD', loyaltyTier: null, emailVerified: true, createdAt: '2025-01-01T00:00:00.000Z', identityProviders: [] },
  { id: 'usr_cust_001', email: 'customer@meridian.test', password: 'customer', firstName: 'Customer', lastName: 'User', roles: ['customer'], permissions: [], locale: 'en-US', region: 'US', currency: 'USD', loyaltyTier: 'gold', emailVerified: true, createdAt: '2025-06-15T00:00:00.000Z', identityProviders: [] },
]

const sessions = new Map<string, DemoSession>()
let registeredUsers: DemoUser[] = [...DEMO_USERS]

function generateToken(): string {
  return randomBytes(32).toString('hex')
}

export function demoLogin(email: string, password: string): { tokens: { accessToken: string; refreshToken: string; accessTokenExpiresAt: string; refreshTokenExpiresAt: string; tokenType: string }; user: DemoUser } | null {
  const user = registeredUsers.find(u => u.email === email.toLowerCase())
  if (!user || user.password !== password) return null
  const accessToken = generateToken()
  const refreshToken = generateToken()
  const now = Date.now()
  const session: DemoSession = {
    userId: user.id,
    accessToken,
    refreshToken,
    accessTokenExpiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(now).toISOString(),
  }
  sessions.set(accessToken, session)
  sessions.set(refreshToken, session)
  return {
    tokens: {
      accessToken,
      refreshToken,
      accessTokenExpiresAt: session.accessTokenExpiresAt,
      refreshTokenExpiresAt: session.refreshTokenExpiresAt,
      tokenType: 'Bearer',
    },
    user,
  }
}

export function demoRegister(input: { email: string; password: string; firstName?: string; lastName?: string; locale?: string; region?: string; currency?: string }): { tokens: { accessToken: string; refreshToken: string; accessTokenExpiresAt: string; refreshTokenExpiresAt: string; tokenType: string }; user: DemoUser } | null {
  const email = input.email.toLowerCase()
  if (registeredUsers.find(u => u.email === email)) return null
  const id = `usr_${generateToken().slice(0, 8)}`
  const now = new Date().toISOString()
  const user: DemoUser = {
    id,
    email,
    password: input.password,
    firstName: input.firstName ?? null,
    lastName: input.lastName ?? null,
    roles: ['customer'],
    permissions: [],
    locale: input.locale ?? 'en-US',
    region: input.region ?? 'US',
    currency: input.currency ?? 'USD',
    loyaltyTier: null,
    emailVerified: false,
    createdAt: now,
    identityProviders: [],
  }
  registeredUsers.push(user)
  const accessToken = generateToken()
  const refreshToken = generateToken()
  const session: DemoSession = {
    userId: user.id,
    accessToken,
    refreshToken,
    accessTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: now,
  }
  sessions.set(accessToken, session)
  sessions.set(refreshToken, session)
  return {
    tokens: { accessToken, refreshToken, accessTokenExpiresAt: session.accessTokenExpiresAt, refreshTokenExpiresAt: session.refreshTokenExpiresAt, tokenType: 'Bearer' },
    user,
  }
}

export function demoGetUserByToken(accessToken: string): DemoUser | null {
  const session = sessions.get(accessToken)
  if (!session) return null
  if (new Date(session.accessTokenExpiresAt) < new Date()) {
    sessions.delete(accessToken)
    return null
  }
  return registeredUsers.find(u => u.id === session.userId) ?? null
}

export function demoRefreshToken(refreshToken: string): { accessToken: string; refreshToken: string; accessTokenExpiresAt: string; refreshTokenExpiresAt: string; tokenType: string } | null {
  const session = sessions.get(refreshToken)
  if (!session) return null
  if (new Date(session.refreshTokenExpiresAt) < new Date()) {
    sessions.delete(session.accessToken)
    sessions.delete(refreshToken)
    return null
  }
  const newAccessToken = generateToken()
  const newRefreshToken = generateToken()
  const now = Date.now()
  sessions.delete(session.accessToken)
  sessions.delete(refreshToken)
  session.accessToken = newAccessToken
  session.refreshToken = newRefreshToken
  session.accessTokenExpiresAt = new Date(now + 24 * 60 * 60 * 1000).toISOString()
  session.refreshTokenExpiresAt = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString()
  sessions.set(newAccessToken, session)
  sessions.set(newRefreshToken, session)
  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    accessTokenExpiresAt: session.accessTokenExpiresAt,
    refreshTokenExpiresAt: session.refreshTokenExpiresAt,
    tokenType: 'Bearer',
  }
}

export function demoLogout(accessToken: string, refreshToken: string): void {
  sessions.delete(accessToken)
  sessions.delete(refreshToken)
}

export function demoGetUserById(id: string): DemoUser | null {
  return registeredUsers.find(u => u.id === id) ?? null
}

export function demoUpdatePassword(userId: string, currentPassword: string, newPassword: string): boolean {
  const user = registeredUsers.find(u => u.id === userId)
  if (!user || user.password !== currentPassword) return false
  user.password = newPassword
  return true
}

export function demoResetPassword(token: string, newPassword: string): boolean {
  const user = registeredUsers.find(u => u.id === token)
  if (!user) return false
  user.password = newPassword
  return true
}

export type { DemoUser }
