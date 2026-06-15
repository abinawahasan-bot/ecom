import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { TokenService } from '../token.service'
import { PrismaService } from '../../prisma/prisma.service'
import { RbacService } from '../../../modules/rbac/rbac.service'
import type { JwtPayload, AuthUser } from '../interfaces/auth.interface'

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, 'admin-jwt') {
  constructor(
    config: ConfigService,
    private readonly tokenService: TokenService,
    private readonly prisma: PrismaService,
    private readonly rbac: RbacService,
  ) {
    const accessSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET')
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: accessSecret,
      issuer: config.get<string>('JWT_ISSUER', 'meridian'),
      audience: config.get<string>('JWT_AUDIENCE', 'meridian-api'),
      algorithms: ['HS256'],
    })
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (payload.scope !== 'admin') {
      throw new UnauthorizedException('Invalid token scope')
    }
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    })
    if (!admin || admin.status !== 'active' || admin.deletedAt) {
      throw new UnauthorizedException('Admin account is no longer active')
    }
    const session = await this.prisma.session.findUnique({ where: { id: payload.sid } })
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session is no longer valid')
    }
    const permissions = this.rbac.expandPermissions(payload.roles as never[])
    return {
      id: admin.id,
      email: admin.email,
      scope: 'admin',
      roles: payload.roles,
      permissions,
      sessionId: payload.sid,
    }
  }
}
