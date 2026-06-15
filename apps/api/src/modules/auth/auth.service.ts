import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../common/prisma/prisma.service'
import { Argon2Service } from '../../../common/crypto/argon2.service'
import { TokenService } from '../../../common/auth/token.service'
import { RbacService } from '../../rbac/rbac.service'
import {
  InvalidCredentialsError,
  EmailAlreadyExistsError,
  AccountSuspendedError,
  AccountClosedError,
  AccountLockedError,
  InvalidTokenError,
  TooManyRequestsError,
} from '../errors/auth.errors'
import { NotificationService } from '../../notification/notification.service'
import type { AuthTokens, AuthScope, Role } from '../../../common/auth/interfaces/auth.interface'
import { randomBytes } from 'node:crypto'

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MIN = 15
const RATE_LIMIT_WINDOW_SEC = 900
const RATE_LIMIT_MAX_ATTEMPTS = 10

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly argon: Argon2Service,
    private readonly token: TokenService,
    private readonly rbac: RbacService,
    private readonly notification: NotificationService,
    private readonly config: ConfigService,
  ) {}

  async register(input: { email: string; password: string; firstName?: string; lastName?: string; acceptMarketing?: boolean; locale?: string; region?: string; currency?: string }, metadata: { ip: string; userAgent: string }): Promise<AuthTokens> {
    const existing = await this.prisma.customer.findUnique({
      where: { email: input.email },
    })
    if (existing && !existing.deletedAt) {
      throw new EmailAlreadyExistsError(input.email)
    }

    const passwordHash = await this.argon.hash(input.password)

    const customer = await this.prisma.$transaction(async tx => {
      const customer = await tx.customer.create({
        data: {
          email: input.email,
          status: 'active',
          firstName: input.firstName,
          lastName: input.lastName,
          locale: input.locale ?? 'en-US',
          region: input.region ?? 'US',
          currency: input.currency ?? 'USD',
          acceptsMarketing: input.acceptMarketing ?? false,
          marketingOptInAt: input.acceptMarketing ? new Date() : null,
        },
      })

      await tx.customerIdentity.create({
        data: {
          customerId: customer.id,
          provider: 'email',
          subject: input.email,
          passwordHash,
        },
      })

      return customer
    })

    await this.issueEmailVerification(customer.id, customer.email, 'customer')

    return this.issueNewSession(
      customer.id,
      'customer',
      ['customer'],
      metadata,
      input.acceptMarketing ?? false,
    )
  }

  async login(input: { email: string; password: string; rememberMe?: boolean }, metadata: { ip: string; userAgent: string }): Promise<AuthTokens> {
    await this.checkRateLimit(`login:${input.email}`)

    const customer = await this.prisma.customer.findUnique({
      where: { email: input.email },
    })

    if (!customer || customer.deletedAt) {
      await this.argon.verify(
        '$argon2id$v=19$m=65536,t=3,p=1$YWFhYWFhYWFhYWFhYWFhYQ$Yh7m0Q4z9k5xJLx6KvN0p7qRrZ2V8W3jBcD4fG5hI6k',
        input.password,
      )
      throw new InvalidCredentialsError()
    }

    if (customer.status === 'suspended') throw new AccountSuspendedError()
    if (customer.status === 'closed') throw new AccountClosedError()

    if (customer.lockedUntil && customer.lockedUntil > new Date()) {
      throw new AccountLockedError(customer.lockedUntil)
    }

    const identity = await this.prisma.customerIdentity.findUnique({
      where: {
        customerId_provider: { customerId: customer.id, provider: 'email' },
      },
    })

    if (!identity?.passwordHash) {
      throw new InvalidCredentialsError()
    }

    const passwordValid = await this.argon.verify(identity.passwordHash, input.password)
    if (!passwordValid) {
      await this.recordFailedAttempt(customer.id)
      throw new InvalidCredentialsError()
    }

    if (await this.argon.needsRehash(identity.passwordHash)) {
      const newHash = await this.argon.hash(input.password)
      await this.prisma.customerIdentity.update({
        where: { id: identity.id },
        data: { passwordHash: newHash },
      })
    }

    await this.clearFailedAttempts(customer.id)
    await this.clearRateLimit(`login:${input.email}`)

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: { lastLoginAt: new Date(), lastLoginIp: metadata.ip },
    })

    return this.issueNewSession(
      customer.id,
      'customer',
      ['customer'],
      metadata,
      input.rememberMe ?? false,
    )
  }

  async logout(refreshToken: string, logoutAll: boolean, userId: string, sessionId: string): Promise<void> {
    try {
      const payload = await this.token.verifyRefreshToken(refreshToken)
      await this.token.revokeRefreshToken(payload.jti)
    } catch {
      // ignore
    }
    if (logoutAll) {
      await this.token.revokeAllUserTokens(userId)
    }
    await this.prisma.session.delete({ where: { id: sessionId } }).catch(() => null)
  }

  async refresh(refreshToken: string, metadata: { ip: string; userAgent: string }): Promise<AuthTokens> {
    const rotation = await this.token.rotateRefreshToken(refreshToken)
    if (!rotation) {
      throw new InvalidTokenError('Refresh token is invalid or has been revoked')
    }
    const { payload } = rotation

    if (payload.scope === 'customer') {
      const customer = await this.prisma.customer.findUnique({
        where: { id: payload.sub },
      })
      if (!customer || customer.status !== 'active') {
        throw new InvalidTokenError('Account is no longer active')
      }
      return this.token.issueRotatedTokens({
        userId: customer.id,
        scope: 'customer',
        sessionId: payload.sid,
        roles: ['customer'],
        permissions: this.rbac.expandPermissions(['customer']),
        rememberMe: false,
      })
    }

    throw new InvalidTokenError('Unsupported token scope')
  }

  async forgotPassword(email: string): Promise<void> {
    await this.checkRateLimit(`forgot:${email}`)
    const customer = await this.prisma.customer.findUnique({ where: { email } })
    if (!customer || customer.deletedAt) {
      return
    }
    const { token } = await this.token.issueOneTimeToken({
      userId: customer.id,
      scope: 'customer',
      purpose: 'password_reset',
      expiresInSeconds: 3600,
    })
    const resetUrl = `${this.config.getOrThrow<string>('WEB_URL')}/reset-password?token=${encodeURIComponent(token)}`
    await this.notification.sendPasswordReset(customer.email, customer.locale, resetUrl)
    await this.recordRateLimit(`forgot:${email}`)
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    let payload
    try {
      payload = await this.token.verifyOneTimeToken(token, 'password_reset')
    } catch (e) {
      throw new InvalidTokenError((e as Error).message)
    }
    if (payload.scope !== 'customer') {
      throw new InvalidTokenError()
    }

    const customer = await this.prisma.customer.findUnique({ where: { id: payload.sub } })
    if (!customer || customer.status !== 'active') {
      throw new InvalidTokenError()
    }

    const newHash = await this.argon.hash(newPassword)
    await this.prisma.$transaction([
      this.prisma.customerIdentity.update({
        where: { customerId_provider: { customerId: customer.id, provider: 'email' } },
        data: { passwordHash: newHash },
      }),
      this.prisma.customer.update({
        where: { id: customer.id },
        data: {
          failedAttempts: 0,
          lockedUntil: null,
          passwordChangedAt: new Date(),
        },
      }),
    ])

    await this.token.consumeOneTimeToken(payload.jti)
    await this.token.revokeAllUserTokens(customer.id)
    await this.notification.sendPasswordChanged(customer.email, customer.locale)
  }

  async verifyEmail(token: string): Promise<void> {
    let payload
    try {
      payload = await this.token.verifyOneTimeToken(token, 'email_verification')
    } catch (e) {
      throw new InvalidTokenError((e as Error).message)
    }
    if (payload.scope !== 'customer') {
      throw new InvalidTokenError()
    }

    await this.prisma.customer.update({
      where: { id: payload.sub },
      data: { emailVerifiedAt: new Date() },
    })
    await this.token.consumeOneTimeToken(payload.jti)
  }

  async resendVerification(email: string): Promise<void> {
    await this.checkRateLimit(`verify:${email}`)
    const customer = await this.prisma.customer.findUnique({ where: { email } })
    if (!customer || customer.deletedAt) return
    if (customer.emailVerifiedAt) return
    await this.issueEmailVerification(customer.id, customer.email, 'customer')
    await this.recordRateLimit(`verify:${email}`)
  }

  async changePassword(
    customerId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const identity = await this.prisma.customerIdentity.findUnique({
      where: { customerId_provider: { customerId, provider: 'email' } },
    })
    if (!identity?.passwordHash) {
      throw new InvalidCredentialsError('No password set for this account')
    }
    const valid = await this.argon.verify(identity.passwordHash, currentPassword)
    if (!valid) throw new InvalidCredentialsError('Current password is incorrect')

    const newHash = await this.argon.hash(newPassword)
    await this.prisma.customerIdentity.update({
      where: { id: identity.id },
      data: { passwordHash: newHash },
    })
    await this.prisma.customer.update({
      where: { id: customerId },
      data: { passwordChangedAt: new Date() },
    })
    await this.token.revokeAllUserTokens(customerId)
  }

  async getMe(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        identities: { select: { provider: true, lastUsedAt: true } },
        loyaltyEnrollment: { include: { tier: true } },
      },
    })
    if (!customer) throw new InvalidTokenError('Customer not found')
    return {
      id: customer.id,
      email: customer.email,
      firstName: customer.firstName,
      lastName: customer.lastName,
      emailVerified: !!customer.emailVerifiedAt,
      locale: customer.locale,
      region: customer.region,
      currency: customer.currency,
      roles: ['customer' as Role],
      permissions: this.rbac.expandPermissions(['customer']),
      identityProviders: customer.identities.map(i => i.provider),
      loyaltyTier: customer.loyaltyEnrollment?.tier.code ?? null,
      createdAt: customer.createdAt,
    }
  }

  private async issueNewSession(
    userId: string,
    scope: AuthScope,
    roles: Role[],
    metadata: { ip: string; userAgent: string },
    rememberMe: boolean,
  ): Promise<AuthTokens> {
    const sessionId = randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + (rememberMe ? 30 : 7) * 24 * 60 * 60 * 1000)
    await this.prisma.session.create({
      data: {
        id: sessionId,
        customerId: scope === 'customer' ? userId : null,
        ip: metadata.ip,
        userAgent: metadata.userAgent,
        expiresAt,
      },
    })

    const permissions = this.rbac.expandPermissions(roles)
    return this.token.issueTokens({
      userId,
      scope,
      roles: roles as string[],
      permissions,
      sessionId,
      rememberMe,
    })
  }

  private async issueEmailVerification(userId: string, email: string, scope: AuthScope): Promise<void> {
    const { token } = await this.token.issueOneTimeToken({
      userId,
      scope,
      purpose: 'email_verification',
      expiresInSeconds: 86400,
    })
    const verifyUrl = `${this.config.getOrThrow<string>('WEB_URL')}/verify-email?token=${encodeURIComponent(token)}`
    await this.notification.sendEmailVerification(email, 'en-US', verifyUrl)
  }

  private async recordFailedAttempt(customerId: string): Promise<void> {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } })
    if (!customer) return
    const failed = customer.failedAttempts + 1
    const lockedUntil = failed >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCKOUT_DURATION_MIN * 60 * 1000)
      : null
    await this.prisma.customer.update({
      where: { id: customerId },
      data: { failedAttempts: failed, lockedUntil },
    })
  }

  private async clearFailedAttempts(customerId: string): Promise<void> {
    await this.prisma.customer.update({
      where: { id: customerId },
      data: { failedAttempts: 0, lockedUntil: null },
    })
  }

  private async checkRateLimit(key: string): Promise<void> {
    const redis = this.token.getRedis()
    const count = await redis.get(`rl:${key}`)
    if (count && parseInt(count, 10) >= RATE_LIMIT_MAX_ATTEMPTS) {
      const ttl = await redis.ttl(`rl:${key}`)
      throw new TooManyRequestsError(ttl > 0 ? ttl : RATE_LIMIT_WINDOW_SEC)
    }
  }

  private async recordRateLimit(key: string): Promise<void> {
    const redis = this.token.getRedis()
    const fullKey = `rl:${key}`
    const exists = await redis.exists(fullKey)
    if (!exists) {
      await redis.setex(fullKey, RATE_LIMIT_WINDOW_SEC, '1')
    } else {
      await redis.incr(fullKey)
    }
  }

  private async clearRateLimit(key: string): Promise<void> {
    await this.token.getRedis().del(`rl:${key}`)
  }
}
