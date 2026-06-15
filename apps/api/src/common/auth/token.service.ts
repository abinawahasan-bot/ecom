import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { Redis } from 'ioredis'
import type {
  JwtPayload,
  RefreshTokenPayload,
  OneTimeTokenPayload,
  AuthTokens,
  AuthScope,
} from '../interfaces/auth.interface'

export interface AccessTokenConfig {
  issuer: string
  audience: string
  expiresInSeconds: number
}

export interface RefreshTokenConfig {
  expiresInSeconds: number
  rememberMeExpiresInSeconds: number
}

@Injectable()
export class TokenService implements OnModuleInit, OnModuleDestroy {
  private readonly accessSecret: Uint8Array
  private readonly refreshSecret: Uint8Array
  private readonly oneTimeSecret: Uint8Array
  private readonly issuer: string
  private readonly audience: string
  private readonly accessExpiresIn: number
  private readonly refreshExpiresIn: number
  private readonly refreshRememberExpiresIn: number
  private redis: Redis

  constructor(private readonly config: ConfigService) {
    const accessSecret = this.config.getOrThrow<string>('JWT_ACCESS_SECRET')
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET')
    const oneTimeSecret = this.config.getOrThrow<string>('JWT_ONE_TIME_SECRET')
    if (accessSecret.length < 32 || refreshSecret.length < 32 || oneTimeSecret.length < 32) {
      throw new Error('JWT secrets must be at least 32 characters')
    }
    this.accessSecret = new TextEncoder().encode(accessSecret)
    this.refreshSecret = new TextEncoder().encode(refreshSecret)
    this.oneTimeSecret = new TextEncoder().encode(oneTimeSecret)
    this.issuer = this.config.get<string>('JWT_ISSUER', 'meridian')
    this.audience = this.config.get<string>('JWT_AUDIENCE', 'meridian-api')
    this.accessExpiresIn = this.config.get<number>('JWT_ACCESS_EXPIRES_IN', 900)
    this.refreshExpiresIn = this.config.get<number>('JWT_REFRESH_EXPIRES_IN', 604800)
    this.refreshRememberExpiresIn = this.config.get<number>('JWT_REFRESH_REMEMBER_EXPIRES_IN', 2592000)
  }

  onModuleInit() {
    this.redis = new Redis({
      host: this.config.getOrThrow<string>('REDIS_HOST'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get<string>('REDIS_PASSWORD'),
      db: this.config.get<number>('REDIS_DB', 0),
      keyPrefix: 'token:',
      maxRetriesPerRequest: 3,
    })
  }

  async onModuleDestroy() {
    await this.redis?.quit()
  }

  async issueTokens(params: {
    userId: string
    scope: AuthScope
    roles: string[]
    permissions: string[]
    sessionId: string
    rememberMe?: boolean
  }): Promise<AuthTokens> {
    const now = Math.floor(Date.now() / 1000)
    const refreshExpiry = params.rememberMe ? this.refreshRememberExpiresIn : this.refreshExpiresIn
    const accessExp = now + this.accessExpiresIn
    const refreshExp = now + refreshExpiry

    const accessToken = await new SignJWT({
      scope: params.scope,
      roles: params.roles,
      permissions: params.permissions,
      sid: params.sessionId,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(params.userId)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt(now)
      .setExpirationTime(accessExp)
      .setJti(randomBytes(16).toString('hex'))
      .sign(this.accessSecret)

    const refreshJti = randomBytes(32).toString('hex')
    const refreshToken = await new SignJWT({
      scope: params.scope,
      sid: params.sessionId,
      jti: refreshJti,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(params.userId)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt(now)
      .setExpirationTime(refreshExp)
      .setJti(refreshJti)
      .sign(this.refreshSecret)

    await this.storeRefreshToken({
      userId: params.userId,
      scope: params.scope,
      sessionId: params.sessionId,
      jti: refreshJti,
      expiresAt: refreshExp,
    })

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresAt: new Date(accessExp * 1000),
      refreshTokenExpiresAt: new Date(refreshExp * 1000),
      tokenType: 'Bearer',
    }
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    const { payload } = await jwtVerify(token, this.accessSecret, {
      issuer: this.issuer,
      audience: this.audience,
    })
    return this.toJwtPayload(payload)
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    const { payload } = await jwtVerify(token, this.refreshSecret, {
      issuer: this.issuer,
      audience: this.audience,
    })
    return this.toRefreshTokenPayload(payload)
  }

  async rotateRefreshToken(oldToken: string): Promise<{
    payload: RefreshTokenPayload
  } | null> {
    let payload: RefreshTokenPayload
    try {
      payload = await this.verifyRefreshToken(oldToken)
    } catch {
      return null
    }

    const stored = await this.redis.get(`refresh:${payload.jti}`)
    if (!stored) return null

    const storedData = JSON.parse(stored) as {
      userId: string
      sessionId: string
      scope: AuthScope
      used: boolean
    }
    if (storedData.used) {
      await this.revokeAllUserTokens(payload.sub, storedData.sessionId)
      await this.revokeAllUserTokens(payload.sub)
      return null
    }

    await this.redis.del(`refresh:${payload.jti}`)
    return { payload }
  }

  async issueRotatedTokens(params: {
    userId: string
    scope: AuthScope
    sessionId: string
    roles: string[]
    permissions: string[]
    rememberMe?: boolean
  }): Promise<AuthTokens> {
    return this.issueTokens({
      userId: params.userId,
      scope: params.scope,
      sessionId: params.sessionId,
      roles: params.roles,
      permissions: params.permissions,
      rememberMe: params.rememberMe,
    })
  }

  async revokeRefreshToken(jti: string): Promise<void> {
    await this.redis.del(`refresh:${jti}`)
  }

  async revokeAllUserTokens(userId: string, sessionId?: string): Promise<void> {
    const pattern = sessionId
      ? `refresh:*`
      : `refresh:*`
    const keys = await this.redis.keys(pattern)
    if (keys.length === 0) return
    const pipeline = this.redis.pipeline()
    for (const key of keys) {
      const data = await this.redis.get(key)
      if (!data) continue
      const parsed = JSON.parse(data) as { userId: string; sessionId?: string }
      if (parsed.userId !== userId) continue
      if (sessionId && parsed.sessionId !== sessionId) continue
      pipeline.del(key)
    }
    await pipeline.exec()
  }

  getRedis(): Redis {
    return this.redis
  }

  async issueOneTimeToken(params: {
    userId: string
    scope: AuthScope
    purpose: 'email_verification' | 'password_reset' | 'magic_link'
    expiresInSeconds: number
  }): Promise<{ token: string; jti: string; expiresAt: Date }> {
    const now = Math.floor(Date.now() / 1000)
    const exp = now + params.expiresInSeconds
    const jti = randomBytes(16).toString('hex')

    const token = await new SignJWT({
      scope: params.scope,
      purpose: params.purpose,
      jti,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(params.userId)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt(now)
      .setExpirationTime(exp)
      .setJti(jti)
      .sign(this.oneTimeSecret)

    await this.redis.setex(
      `onet:${jti}`,
      params.expiresInSeconds,
      JSON.stringify({ userId: params.userId, purpose: params.purpose, used: false }),
    )

    return {
      token,
      jti,
      expiresAt: new Date(exp * 1000),
    }
  }

  async verifyOneTimeToken(
    token: string,
    expectedPurpose: 'email_verification' | 'password_reset' | 'magic_link',
  ): Promise<OneTimeTokenPayload> {
    const { payload } = await jwtVerify(token, this.oneTimeSecret, {
      issuer: this.issuer,
      audience: this.audience,
    })
    const oneTime = this.toOneTimeTokenPayload(payload)
    if (oneTime.purpose !== expectedPurpose) {
      throw new Error('Token purpose mismatch')
    }
    const stored = await this.redis.get(`onet:${oneTime.jti}`)
    if (!stored) throw new Error('Token expired or already used')
    const data = JSON.parse(stored) as { used: boolean }
    if (data.used) throw new Error('Token already used')
    return oneTime
  }

  async consumeOneTimeToken(jti: string): Promise<void> {
    const stored = await this.redis.get(`onet:${jti}`)
    if (!stored) return
    const data = JSON.parse(stored) as { userId: string; purpose: string; used: boolean }
    data.used = true
    await this.redis.setex(`onet:${jti}`, 3600, JSON.stringify(data))
  }

  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
  }

  constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false
    return timingSafeEqual(Buffer.from(a), Buffer.from(b))
  }

  private async storeRefreshToken(params: {
    userId: string
    scope: AuthScope
    sessionId: string
    jti: string
    expiresAt: number
  }): Promise<void> {
    const ttl = params.expiresAt - Math.floor(Date.now() / 1000)
    await this.redis.setex(
      `refresh:${params.jti}`,
      ttl,
      JSON.stringify({
        userId: params.userId,
        scope: params.scope,
        sessionId: params.sessionId,
        used: false,
      }),
    )
  }

  private toJwtPayload(payload: JWTPayload): JwtPayload {
    return {
      sub: payload.sub as string,
      scope: payload.scope as AuthScope,
      roles: (payload.roles as string[]) ?? [],
      permissions: (payload.permissions as string[]) ?? [],
      sid: payload.sid as string,
      iat: payload.iat as number,
      exp: payload.exp as number,
    }
  }

  private toRefreshTokenPayload(payload: JWTPayload): RefreshTokenPayload {
    return {
      sub: payload.sub as string,
      scope: payload.scope as AuthScope,
      sid: payload.sid as string,
      jti: payload.jti as string,
      iat: payload.iat as number,
      exp: payload.exp as number,
    }
  }

  private toOneTimeTokenPayload(payload: JWTPayload): OneTimeTokenPayload {
    return {
      sub: payload.sub as string,
      scope: payload.scope as AuthScope,
      purpose: payload.purpose as 'email_verification' | 'password_reset' | 'magic_link',
      iat: payload.iat as number,
      exp: payload.exp as number,
      jti: payload.jti as string,
    }
  }
}
