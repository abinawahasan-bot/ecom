import { Injectable, Logger, UnauthorizedException, ForbiddenException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../common/prisma/prisma.service'
import { Argon2Service } from '../../../common/crypto/argon2.service'
import { TokenService } from '../../../common/auth/token.service'
import { RbacService } from '../../rbac/rbac.service'
import { randomBytes } from 'node:crypto'
import { authenticator } from 'otplib'
import * as QRCode from 'qrcode'
import { NotificationService } from '../../notification/notification.service'
import { AuditService } from '../../audit/audit.service'
import type { AuthTokens, Role } from '../../../common/auth/interfaces/auth.interface'
import { AdminLoginDto } from './dto/admin-auth.dto'

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MIN = 15

@Injectable()
export class AdminAuthService {
  private readonly logger = new Logger(AdminAuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly argon: Argon2Service,
    private readonly token: TokenService,
    private readonly rbac: RbacService,
    private readonly notification: NotificationService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  async login(
    input: AdminLoginDto,
    metadata: { ip: string; userAgent: string },
  ): Promise<AuthTokens> {
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: input.email },
      include: { role: true },
    })

    if (!admin || admin.status !== 'active' || admin.deletedAt) {
      await this.argon.verify(
        '$argon2id$v=19$m=65536,t=3,p=1$YWFhYWFhYWFhYWFhYWFhYQ$Yh7m0Q4z9k5xJLx6KvN0p7qRrZ2V8W3jBcD4fG5hI6k',
        input.password,
      )
      throw new UnauthorizedException('Invalid credentials')
    }

    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      throw new ForbiddenException(`Account locked until ${admin.lockedUntil.toISOString()}`)
    }

    if (admin.twoFactorEnabled) {
      if (!input.totpCode) {
        throw new ForbiddenException('2FA code required')
      }
      if (!admin.twoFactorSecret) {
        throw new ForbiddenException('2FA misconfigured')
      }
      const isValid = authenticator.check(input.totpCode, admin.twoFactorSecret)
      if (!isValid) {
        await this.recordFailedAttempt(admin.id)
        throw new UnauthorizedException('Invalid 2FA code')
      }
    }

    const passwordValid = await this.argon.verify(admin.passwordHash, input.password)
    if (!passwordValid) {
      await this.recordFailedAttempt(admin.id)
      throw new UnauthorizedException('Invalid credentials')
    }

    if (await this.argon.needsRehash(admin.passwordHash)) {
      const newHash = await this.argon.hash(input.password)
      await this.prisma.adminUser.update({
        where: { id: admin.id },
        data: { passwordHash: newHash },
      })
    }

    await this.clearFailedAttempts(admin.id)

    const roles = this.parseRoleNames(admin.role.permissions, admin.role.name)
    const tokens = await this.issueNewSession(
      admin.id,
      admin.email,
      roles,
      metadata,
    )

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date(), lastLoginIp: metadata.ip },
    })

    await this.audit.log({
      actorType: 'admin',
      actorId: admin.id,
      action: 'admin.login',
      targetType: 'admin_user',
      targetId: admin.id,
      ip: metadata.ip,
      userAgent: metadata.userAgent,
    })

    return tokens
  }

  async logout(refreshToken: string, userId: string, sessionId: string): Promise<void> {
    try {
      const payload = await this.token.verifyRefreshToken(refreshToken)
      await this.token.revokeRefreshToken(payload.jti)
    } catch {
      // ignore
    }
    await this.token.revokeAllUserTokens(userId)
  }

  async refresh(refreshToken: string, metadata: { ip: string; userAgent: string }): Promise<AuthTokens> {
    const rotation = await this.token.rotateRefreshToken(refreshToken)
    if (!rotation) {
      throw new UnauthorizedException('Invalid refresh token')
    }
    const { payload } = rotation

    const admin = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    })
    if (!admin || admin.status !== 'active') {
      throw new UnauthorizedException('Admin no longer active')
    }
    const roles = this.parseRoleNames(admin.role.permissions, admin.role.name)
    return this.token.issueRotatedTokens({
      userId: admin.id,
      scope: 'admin',
      sessionId: payload.sid,
      roles: roles as string[],
      permissions: this.rbac.expandPermissions(roles),
      rememberMe: false,
    })
  }

  async enable2fa(adminId: string): Promise<{ secret: string; otpauthUrl: string; qrCodeDataUrl: string }> {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } })
    if (!admin) throw new UnauthorizedException('Admin not found')

    const secret = authenticator.generateSecret()
    const issuer = this.config.get<string>('APP_NAME', 'Meridian')
    const otpauthUrl = authenticator.keyuri(admin.email, issuer, secret)
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl)

    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { twoFactorSecret: secret },
    })

    return { secret, otpauthUrl, qrCodeDataUrl }
  }

  async confirm2fa(adminId: string, code: string): Promise<void> {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } })
    if (!admin?.twoFactorSecret) throw new ForbiddenException('2FA not initialized')
    const isValid = authenticator.check(code, admin.twoFactorSecret)
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code')
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { twoFactorEnabled: true },
    })
  }

  async disable2fa(adminId: string, code: string): Promise<void> {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } })
    if (!admin?.twoFactorSecret) throw new ForbiddenException('2FA not enabled')
    const isValid = authenticator.check(code, admin.twoFactorSecret)
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code')
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    })
  }

  private parseRoleNames(permissions: string[], roleName: string): Role[] {
    const roles: Role[] = []
    const name = roleName.toLowerCase()
    if (name === 'super_admin' || permissions.includes('*:*')) roles.push('super_admin')
    if (permissions.length > 0 && !roles.includes('super_admin')) {
      if (name.includes('admin')) roles.push('admin')
      else if (name.includes('manager')) roles.push('manager')
      else if (name.includes('staff')) roles.push('staff')
    }
    return roles
  }

  private async issueNewSession(
    userId: string,
    email: string,
    roles: Role[],
    metadata: { ip: string; userAgent: string },
  ): Promise<AuthTokens> {
    const sessionId = randomBytes(24).toString('hex')
    await this.prisma.session.create({
      data: {
        id: sessionId,
        adminUserId: userId,
        ip: metadata.ip,
        userAgent: metadata.userAgent,
        expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
      },
    })

    const permissions = this.rbac.expandPermissions(roles)
    return this.token.issueTokens({
      userId,
      scope: 'admin',
      roles: roles as string[],
      permissions,
      sessionId,
      rememberMe: false,
    })
  }

  private async recordFailedAttempt(adminId: string): Promise<void> {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } })
    if (!admin) return
    const failed = admin.failedAttempts + 1
    const lockedUntil = failed >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCKOUT_DURATION_MIN * 60 * 1000)
      : null
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { failedAttempts: failed, lockedUntil },
    })
  }

  private async clearFailedAttempts(adminId: string): Promise<void> {
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { failedAttempts: 0, lockedUntil: null },
    })
  }
}
