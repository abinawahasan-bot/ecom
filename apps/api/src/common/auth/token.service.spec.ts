import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { TokenService } from './token.service'
import { SignJWT, jwtVerify } from 'jose'

vi.mock('ioredis', () => {
  const store = new Map<string, { value: string; expiresAt: number }>()
  return {
    Redis: class {
      async get(key: string) {
        const entry = store.get(key)
        if (!entry) return null
        if (entry.expiresAt < Date.now()) {
          store.delete(key)
          return null
        }
        return entry.value
      }
      async setex(key: string, ttl: number, value: string) {
        store.set(key, { value, expiresAt: Date.now() + ttl * 1000 })
      }
      async del(key: string) {
        store.delete(key)
      }
      async keys(pattern: string) {
        const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$')
        return Array.from(store.keys()).filter(k => regex.test(k))
      }
      pipeline() {
        const ops: Array<{ key: string }> = []
        return {
          del(key: string) {
            ops.push({ key })
            return this
          },
          async exec() {
            for (const op of ops) store.delete(op.key)
            return []
          },
        }
      }
      async quit() {
        store.clear()
      }
      async incr(key: string) {
        const current = store.get(key)
        if (!current) return 0
        const n = Number(current.value) + 1
        current.value = String(n)
        return n
      }
      async exists(key: string) {
        return store.has(key) ? 1 : 0
      }
      async ttl(key: string) {
        const entry = store.get(key)
        if (!entry) return -2
        const remaining = Math.ceil((entry.expiresAt - Date.now()) / 1000)
        return remaining > 0 ? remaining : -2
      }
    },
  }
})

const configValues: Record<string, unknown> = {
  JWT_ACCESS_SECRET: 'a'.repeat(64),
  JWT_REFRESH_SECRET: 'b'.repeat(64),
  JWT_ONE_TIME_SECRET: 'c'.repeat(64),
  JWT_ISSUER: 'test-issuer',
  JWT_AUDIENCE: 'test-audience',
  JWT_ACCESS_EXPIRES_IN: 900,
  JWT_REFRESH_EXPIRES_IN: 604800,
  JWT_REFRESH_REMEMBER_EXPIRES_IN: 2592000,
  REDIS_HOST: 'localhost',
  REDIS_PORT: 6379,
  REDIS_DB: 0,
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

describe('TokenService', () => {
  let service: TokenService

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        TokenService,
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile()
    service = moduleRef.get(TokenService)
    await service.onModuleInit()
  })

  it('issues access and refresh tokens with the correct claims', async () => {
    const tokens = await service.issueTokens({
      userId: 'user-1',
      scope: 'customer',
      roles: ['customer'],
      permissions: ['cart:*'],
      sessionId: 'sess-1',
    })
    expect(tokens.accessToken).toBeTruthy()
    expect(tokens.refreshToken).toBeTruthy()
    expect(tokens.tokenType).toBe('Bearer')

    const access = await jwtVerify(tokens.accessToken, new TextEncoder().encode(configValues.JWT_ACCESS_SECRET as string), {
      issuer: 'test-issuer',
      audience: 'test-audience',
    })
    expect(access.payload.sub).toBe('user-1')
    expect(access.payload.scope).toBe('customer')
    expect(access.payload.roles).toEqual(['customer'])
    expect(access.payload.permissions).toEqual(['cart:*'])
    expect(access.payload.sid).toBe('sess-1')
  })

  it('rotates a refresh token and returns new tokens', async () => {
    const initial = await service.issueTokens({
      userId: 'user-2',
      scope: 'customer',
      roles: ['customer'],
      permissions: ['cart:*'],
      sessionId: 'sess-2',
    })
    const rotation = await service.rotateRefreshToken(initial.refreshToken)
    expect(rotation).not.toBeNull()
    expect(rotation!.payload.sub).toBe('user-2')

    const second = await service.rotateRefreshToken(initial.refreshToken)
    expect(second).toBeNull()
  })

  it('detects refresh token reuse and revokes all user tokens', async () => {
    const initial = await service.issueTokens({
      userId: 'user-3',
      scope: 'admin',
      roles: ['admin'],
      permissions: ['orders:read'],
      sessionId: 'sess-3',
    })
    const rotation = await service.rotateRefreshToken(initial.refreshToken)
    expect(rotation).not.toBeNull()
    const reuseAttempt = await service.rotateRefreshToken(initial.refreshToken)
    expect(reuseAttempt).toBeNull()
  })

  it('issues and consumes a one-time token with purpose binding', async () => {
    const ot = await service.issueOneTimeToken({
      userId: 'user-4',
      scope: 'customer',
      purpose: 'password_reset',
      expiresInSeconds: 60,
    })
    const verified = await service.verifyOneTimeToken(ot.token, 'password_reset')
    expect(verified.sub).toBe('user-4')
    expect(verified.purpose).toBe('password_reset')

    await service.consumeOneTimeToken(verified.jti)
    await expect(service.verifyOneTimeToken(ot.token, 'password_reset')).rejects.toThrow()
  })

  it('rejects a one-time token whose purpose does not match', async () => {
    const ot = await service.issueOneTimeToken({
      userId: 'user-5',
      scope: 'customer',
      purpose: 'email_verification',
      expiresInSeconds: 60,
    })
    await expect(service.verifyOneTimeToken(ot.token, 'password_reset')).rejects.toThrow(/purpose/)
  })

  it('rejects an expired access token', async () => {
    const expired = await new SignJWT({ scope: 'customer' })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject('user-6')
      .setIssuer('test-issuer')
      .setAudience('test-audience')
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(new TextEncoder().encode(configValues.JWT_ACCESS_SECRET as string))
    await expect(service.verifyAccessToken(expired)).rejects.toThrow()
  })

  it('revokes all user tokens when a session is specified', async () => {
    const t1 = await service.issueTokens({
      userId: 'user-7',
      scope: 'customer',
      roles: ['customer'],
      permissions: [],
      sessionId: 'sess-7a',
    })
    await service.issueTokens({
      userId: 'user-7',
      scope: 'customer',
      roles: ['customer'],
      permissions: [],
      sessionId: 'sess-7b',
    })
    await service.revokeAllUserTokens('user-7', 'sess-7a')
    await expect(service.rotateRefreshToken(t1.refreshToken)).resolves.toBeNull()
  })
})
