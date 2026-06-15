import { Controller, Post, Body, Req, HttpCode, HttpStatus, Ip, Headers, UseGuards, Get, Version } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe'
import { Public } from '../../../common/auth/decorators/public.decorator'
import { CurrentUser } from '../../../common/auth/decorators/current-user.decorator'
import { AdminJwtAuthGuard } from '../../../common/auth/guards/admin-jwt-auth.guard'
import { AdminAuthService } from './admin-auth.service'
import { adminLoginSchema, type AdminLoginDto } from './dto/admin-auth.dto'
import type { AuthUser } from '../../../common/auth/interfaces/auth.interface'

@Controller({ path: 'admin/auth', version: '1' })
export class AdminAuthController {
  constructor(private readonly auth: AdminAuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(adminLoginSchema)) body: AdminLoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const tokens = await this.auth.login(body, { ip, userAgent: userAgent ?? 'unknown' })
    return { data: { tokens } }
  }

  @UseGuards(AdminJwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    return { data: { user } }
  }

  @UseGuards(AdminJwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Body('refreshToken') refreshToken: string,
    @CurrentUser() user: AuthUser,
  ) {
    if (!refreshToken) return
    await this.auth.logout(refreshToken, user.id, user.sessionId)
  }
}
