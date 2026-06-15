import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-custom'
import { type Request } from 'express'
import { TokenService } from '../token.service'
import type { JwtPayload, AuthUser } from '../interfaces/auth.interface'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly tokenService: TokenService) {
    super()
  }

  async validate(req: Request): Promise<AuthUser> {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header')
    }
    const token = authHeader.substring(7)
    let payload: JwtPayload
    try {
      payload = await this.tokenService.verifyAccessToken(token)
    } catch {
      throw new UnauthorizedException('Invalid or expired token')
    }
    return {
      id: payload.sub,
      email: '',
      scope: payload.scope,
      roles: payload.roles,
      permissions: payload.permissions,
      sessionId: payload.sid,
      emailVerified: true,
      status: 'active',
    }
  }
}
