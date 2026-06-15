import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-custom'
import { type Request } from 'express'
import { TokenService } from '../token.service'
import type { RefreshTokenPayload } from '../interfaces/auth.interface'

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(Strategy, 'refresh-jwt') {
  constructor(private readonly tokenService: TokenService) {
    super()
  }

  async validate(req: Request): Promise<RefreshTokenPayload> {
    const body = req.body as { refreshToken?: string }
    const token = body?.refreshToken
    if (!token) {
      throw new UnauthorizedException('Refresh token is required')
    }
    try {
      return await this.tokenService.verifyRefreshToken(token)
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }
  }
}
