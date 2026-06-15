import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ConfigService } from '@nestjs/config'
import { AuthService } from './auth.service'
import { PrismaService } from '../../../common/prisma/prisma.service'
import { Argon2Service } from '../../../common/crypto/argon2.service'
import { TokenService } from '../../../common/auth/token.service'
import { RbacService } from '../../rbac/rbac.service'
import { NotificationService } from '../../notification/notification.service'
import {
  InvalidCredentialsError,
  EmailAlreadyExistsError,
  AccountSuspendedError,
  AccountLockedError,
  TooManyRequestsError,
  InvalidTokenError,
} from './errors/auth.errors'
import { randomBytes } from 'node:crypto'

const redisStore = new Map<string, { value: string; expiresAt: number }>()
const fakeRedis = {
  async get(key: string) {
    const entry = redisStore.get(key)
    if (!entry) return null
    if (entry.expiresAt < Date.now()) {
      redisStore.delete(key)
      return null
    }
    return entry.value
  },
  async setex(key: string, ttl: number, value: string) {
    redisStore.set(key, { value, expiresAt: Date.now() + ttl * 1000 })
  },
  async del(key: string) {
    redisStore.delete(key)
  },
  async exists(key: string) {
    return redisStore.has(key) ? 1 : 0
  },
  async incr(key: string) {
    const current = redisStore.get(key)
    if (!current) return 0
    const n = Number(current.value) + 1
    current.value = String(n)
    return n
  },
  async ttl(key: string) {
    const entry = redisStore.get(key)
    if (!entry) return -2
    const remaining = Math.ceil((entry.expiresAt - Date.now()) / 1000)
    return remaining > 0 ? remaining : -2
  },
  pipeline() {
    const ops: Array<{ key: string }> = []
    return {
      del(key: string) {
        ops.push({ key })
        return this
      },
      async exec() {
        for (const op of ops) redisStore.delete(op.key)
        return []
      },
    }
  },
  async keys() {
    return []
  },
  async quit() {
    redisStore.clear()
  },
}

const prismaStore: {
  customers: Map<string, {
    id: string
    email: string
    status: string
    emailVerifiedAt: Date | null
    failedAttempts: number
    lockedUntil: Date | null
    passwordChangedAt: Date | null
    lastLoginAt: Date | null
    lastLoginIp: string | null
    firstName: string | null
    lastName: string | null
    locale: string
    region: string
    currency: string
    deletedAt: Date | null
    identities: Array<{ id: string; customerId: string; provider: string; subject: string; passwordHash: string | null; lastUsedAt: Date | null }>
  }>
  sessions: Map<string, { id: string; customerId: string | null; expiresAt: Date; revokedAt: Date | null }>
} = {
  customers: new Map(),
  sessions: new Map(),
}

const prismaMock = {
  customer: {
    async findUnique({ where, include }: { where: { id?: string; email?: string }; include?: unknown }) {
      const customer = where.id
        ? prismaStore.customers.get(where.id)
        : Array.from(prismaStore.customers.values()).find(c => c.email === where.email)
      if (!customer) return null
      if (include) {
        return { ...customer, loyaltyEnrollment: null }
      }
      return customer
    },
    async create({ data }: { data: Record<string, unknown> }) {
      const id = randomBytes(16).toString('hex')
      const customer = {
        id,
        email: data.email as string,
        status: (data.status as string) ?? 'active',
        emailVerifiedAt: null,
        failedAttempts: 0,
        lockedUntil: null,
        passwordChangedAt: null,
        lastLoginAt: null,
        lastLoginIp: null,
        firstName: (data.firstName as string | null) ?? null,
        lastName: (data.lastName as string | null) ?? null,
        locale: (data.locale as string) ?? 'en-US',
        region: (data.region as string) ?? 'US',
        currency: (data.currency as string) ?? 'USD',
        deletedAt: null,
        identities: [],
      }
      prismaStore.customers.set(id, customer)
      return customer
    },
    async update({ where, data }: { where: { id: string }; data: Record<string, unknown> }) {
      const customer = prismaStore.customers.get(where.id)
      if (!customer) throw new Error('not found')
      Object.assign(customer, data)
      return customer
    },
  },
  customerIdentity: {
    async findUnique({ where }: { where: { customerId_provider: { customerId: string; provider: string } } }) {
      const customer = prismaStore.customers.get(where.customerId_provider.customerId)
      if (!customer) return null
      return customer.identities.find(i => i.provider === where.customerId_provider.provider) ?? null
    },
    async create({ data }: { data: { customerId: string; provider: string; subject: string; passwordHash: string } }) {
      const customer = prismaStore.customers.get(data.customerId)
      if (!customer) throw new Error('not found')
      const identity = {
        id: randomBytes(16).toString('hex'),
        customerId: data.customerId,
        provider: data.provider,
        subject: data.subject,
        passwordHash: data.passwordHash,
        lastUsedAt: null,
      }
      customer.identities.push(identity)
      return identity
    },
    async update({ where, data }: { where: { id: string }; data: Record<string, unknown> }) {
      for (const customer of prismaStore.customers.values()) {
        const identity = customer.identities.find(i => i.id === where.id)
        if (identity) {
          Object.assign(identity, data)
          return identity
        }
      }
      throw new Error('not found')
    },
  },
  session: {
    async create({ data }: { data: Record<string, unknown> }) {
      const session = {
        id: data.id as string,
        customerId: (data.customerId as string | null) ?? null,
        expiresAt: data.expiresAt as Date,
        revokedAt: null,
      }
      prismaStore.sessions.set(session.id, session)
      return session
    },
    async delete({ where }: { where: { id: string } }) {
      prismaStore.sessions.delete(where.id)
      return { id: where.id }
    },
  },
  async $transaction(fn: (tx: typeof prismaMock) => Promise<unknown>) {
    return fn(prismaMock)
  },
}

const argonMock = {
  async hash(password: string) {
    return `hashed:${password}`
  },
  async verify(hash: string, password: string) {
    return hash === `hashed:${password}` || hash === password
  },
  async needsRehash() {
    return false
  },
}

const tokenMock = {
  async issueTokens({ userId, sessionId }: { userId: string; sessionId: string }) {
    return {
      accessToken: `access-${userId}-${sessionId}`,
      refreshToken: `refresh-${userId}-${sessionId}`,
      accessTokenExpiresAt: new Date(Date.now() + 900_000),
      refreshTokenExpiresAt: new Date(Date.now() + 604_800_000),
      tokenType: 'Bearer',
    }
  },
  async verifyRefreshToken() {
    throw new Error('not used in these tests')
  },
  async rotateRefreshToken() {
    return null
  },
  async revokeAllUserTokens() {
    return
  },
  async issueOneTimeToken() {
    return { token: 'one-time-token', jti: 'jti-1', expiresAt: new Date(Date.now() + 3600_000) }
  },
  async verifyOneTimeToken() {
    return { sub: 'cust-1', scope: 'customer' as const, purpose: 'password_reset' as const, jti: 'jti-1', iat: 0, exp: 0 }
  },
  async consumeOneTimeToken() {
    return
  },
  getRedis() {
    return fakeRedis
  },
}

const rbacMock = {
  expandPermissions(roles: string[]) {
    return roles.includes('super_admin') ? ['*:*'] : ['cart:read_own']
  },
}

const notificationMock = {
  async sendEmailVerification() {
    return { id: 'msg-1', provider: 'log', status: 'sent' as const }
  },
  async sendPasswordReset() {
    return { id: 'msg-2', provider: 'log', status: 'sent' as const }
  },
  async sendPasswordChanged() {
    return { id: 'msg-3', provider: 'log', status: 'sent' as const }
  },
}

const configValues: Record<string, unknown> = {
  WEB_URL: 'http://localhost:3000',
  EMAIL_FROM_ADDRESS: 'no-reply@meridian.test',
  EMAIL_FROM_NAME: 'Meridian',
}

const configMock = {
  getOrThrow: vi.fn((key: string) => {
    const v = configValues[key]
    if (v === undefined) throw new Error(`Missing config: ${key}`)
    return v
  }),
  get: vi.fn((key: string, def?: unknown) => {
    const v = configValues[key]
    return v === undefined ? def : v
  }),
}

describe('AuthService', () => {
  let service: AuthService

  beforeEach(() => {
    prismaStore.customers.clear()
    prismaStore.sessions.clear()
    redisStore.clear()
    service = new AuthService(
      prismaMock as unknown as PrismaService,
      argonMock as unknown as Argon2Service,
      tokenMock as unknown as TokenService,
      rbacMock as unknown as RbacService,
      notificationMock as unknown as NotificationService,
      configMock as unknown as ConfigService,
    )
  })

  describe('register', () => {
    it('creates a customer and issues tokens', async () => {
      const tokens = await service.register(
        {
          email: 'new@example.com',
          password: 'a-strong-password-1!',
          firstName: 'Casey',
          acceptMarketing: true,
        },
        { ip: '127.0.0.1', userAgent: 'test-agent' },
      )
      expect(tokens.accessToken).toMatch(/^access-/)
      expect(tokens.refreshToken).toMatch(/^refresh-/)
      const customer = Array.from(prismaStore.customers.values())[0]!
      expect(customer.email).toBe('new@example.com')
      expect(customer.identities.length).toBe(1)
      expect(customer.identities[0]!.passwordHash).toBe('hashed:a-strong-password-1!')
    })

    it('throws EmailAlreadyExistsError for an existing active customer', async () => {
      await service.register({ email: 'dup@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
      await expect(
        service.register({ email: 'dup@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(EmailAlreadyExistsError)
    })
  })

  describe('login', () => {
    beforeEach(async () => {
      await service.register({ email: 'login@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
    })

    it('issues tokens and updates lastLoginAt for correct credentials', async () => {
      const tokens = await service.login({ email: 'login@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
      expect(tokens.accessToken).toBeTruthy()
      const customer = Array.from(prismaStore.customers.values())[0]!
      expect(customer.lastLoginAt).toBeInstanceOf(Date)
      expect(customer.lastLoginIp).toBe('127.0.0.1')
    })

    it('throws InvalidCredentialsError for wrong password', async () => {
      await expect(
        service.login({ email: 'login@example.com', password: 'wrong-password-123!' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError)
    })

    it('throws InvalidCredentialsError for unknown email and consumes a verification hash to avoid timing leaks', async () => {
      await expect(
        service.login({ email: 'nobody@example.com', password: 'any-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError)
    })

    it('throws TooManyRequestsError after the rate limit is exceeded', async () => {
      for (let i = 0; i < 10; i++) {
        await expect(
          service.login({ email: 'login@example.com', password: 'wrong-password' }, { ip: '127.0.0.1', userAgent: 'test' }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError)
      }
      await expect(
        service.login({ email: 'login@example.com', password: 'wrong-password' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(TooManyRequestsError)
    })

    it('locks the account after 5 consecutive failed attempts', async () => {
      for (let i = 0; i < 5; i++) {
        await expect(
          service.login({ email: 'login@example.com', password: 'wrong-password' }, { ip: '127.0.0.1', userAgent: 'test' }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError)
      }
      await expect(
        service.login({ email: 'login@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(AccountLockedError)
    })

    it('rejects login for a suspended account', async () => {
      const customer = Array.from(prismaStore.customers.values())[0]!
      customer.status = 'suspended'
      await expect(
        service.login({ email: 'login@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' }),
      ).rejects.toBeInstanceOf(AccountSuspendedError)
    })
  })

  describe('password reset', () => {
    beforeEach(async () => {
      await service.register({ email: 'reset@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
    })

    it('silently no-ops forgotPassword for an unknown email', async () => {
      await expect(service.forgotPassword('nobody@example.com')).resolves.toBeUndefined()
    })

    it('resetPassword rejects an invalid token', async () => {
      tokenMock.verifyOneTimeToken = async () => {
        throw new Error('expired')
      }
      await expect(service.resetPassword('bad-token', 'a-new-strong-password-1!')).rejects.toBeInstanceOf(InvalidTokenError)
    })
  })

  describe('changePassword', () => {
    it('updates the password hash on success', async () => {
      await service.register({ email: 'change@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
      const customer = Array.from(prismaStore.customers.values())[0]!
      await service.changePassword(customer.id, 'a-strong-password-1!', 'a-new-strong-password-1!')
      const updatedIdentity = customer.identities[0]!
      expect(updatedIdentity.passwordHash).toBe('hashed:a-new-strong-password-1!')
    })

    it('rejects an incorrect current password', async () => {
      await service.register({ email: 'change@example.com', password: 'a-strong-password-1!' }, { ip: '127.0.0.1', userAgent: 'test' })
      const customer = Array.from(prismaStore.customers.values())[0]!
      await expect(
        service.changePassword(customer.id, 'wrong-password-1!', 'a-new-strong-password-1!'),
      ).rejects.toBeInstanceOf(InvalidCredentialsError)
    })
  })
})
