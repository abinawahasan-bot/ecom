export type AuthUser = {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'admin' | 'manager' | 'staff' | 'customer'
  createdAt: string
}

export type AuthSession = {
  user: AuthUser
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export type AuthProvider = {
  id: string
  name: string
  type: 'email' | 'oauth' | 'demo'
  enabled: boolean
}

export type SignInInput = {
  email: string
  password: string
}

export type SignUpInput = {
  email: string
  password: string
  name: string
}

const DEMO_USERS: Array<AuthUser & { password: string }> = [
  { id: 'u_admin', email: 'admin@meridian.test', name: 'Admin User', role: 'admin', password: 'admin123', createdAt: '2026-01-01T00:00:00Z' },
  { id: 'u_manager', email: 'manager@meridian.test', name: 'Manager User', role: 'manager', password: 'manager123', createdAt: '2026-01-01T00:00:00Z' },
  { id: 'u_staff', email: 'staff@meridian.test', name: 'Staff User', role: 'staff', password: 'staff123', createdAt: '2026-01-01T00:00:00Z' },
  { id: 'u_customer', email: 'customer@meridian.test', name: 'Customer User', role: 'customer', password: 'customer123', createdAt: '2026-01-01T00:00:00Z' },
  { id: 'u_super', email: 'super@meridian.test', name: 'Super Admin', role: 'super_admin', password: 'super123', createdAt: '2026-01-01T00:00:00Z' },
]

const SESSION_KEY = 'meridian.auth.session.v1'
const USER_INDEX_KEY = 'meridian.auth.users.v1'

function readSession(): AuthSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as AuthSession
    if (session.expiresAt < Date.now()) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

function writeSession(session: AuthSession): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

function clearSession(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(SESSION_KEY)
}

function makeToken(): string {
  return `tok_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`
}

function readUsers(): Array<AuthUser & { password: string }> {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(USER_INDEX_KEY)
    if (!raw) {
      localStorage.setItem(USER_INDEX_KEY, JSON.stringify(DEMO_USERS))
      return [...DEMO_USERS]
    }
    return JSON.parse(raw)
  } catch {
    return [...DEMO_USERS]
  }
}

function writeUsers(users: Array<AuthUser & { password: string }>): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_INDEX_KEY, JSON.stringify(users))
}

export const authAdapter = {
  providers: (): AuthProvider[] => [
    { id: 'email', name: 'Email & Password', type: 'email', enabled: true },
    { id: 'demo', name: 'Demo Mode', type: 'demo', enabled: true },
  ],

  async signIn(input: SignInInput): Promise<AuthSession> {
    const users = readUsers()
    const user = users.find((u) => u.email.toLowerCase() === input.email.toLowerCase() && u.password === input.password)
    if (!user) {
      throw new Error('Invalid email or password')
    }
    const { password, ...publicUser } = user
    void password
    const session: AuthSession = {
      user: publicUser,
      accessToken: makeToken(),
      refreshToken: makeToken(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    writeSession(session)
    return session
  },

  async signUp(input: SignUpInput): Promise<AuthSession> {
    const users = readUsers()
    if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error('Email already registered')
    }
    const newUser: AuthUser & { password: string } = {
      id: `u_${Math.random().toString(36).slice(2, 10)}`,
      email: input.email,
      name: input.name,
      role: 'customer',
      password: input.password,
      createdAt: new Date().toISOString(),
    }
    users.push(newUser)
    writeUsers(users)
    const { password, ...publicUser } = newUser
    void password
    const session: AuthSession = {
      user: publicUser,
      accessToken: makeToken(),
      refreshToken: makeToken(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    writeSession(session)
    return session
  },

  async signOut(): Promise<void> {
    clearSession()
  },

  async getSession(): Promise<AuthSession | null> {
    return readSession()
  },

  async refresh(): Promise<AuthSession | null> {
    const session = readSession()
    if (!session) return null
    const refreshed: AuthSession = {
      ...session,
      accessToken: makeToken(),
      refreshToken: makeToken(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    writeSession(refreshed)
    return refreshed
  },

  async resetPassword(email: string): Promise<{ ok: true }> {
    const users = readUsers()
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    if (!user) {
      return { ok: true }
    }
    return { ok: true }
  },

  demoCredentials(): Array<{ email: string; password: string; role: string }> {
    return DEMO_USERS.map((u) => ({ email: u.email, password: u.password, role: u.role }))
  },
}
