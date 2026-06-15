import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
  Ip,
  Headers,
  Version,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import type { Request } from 'express'
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe'
import { Public } from '../../../common/auth/decorators/public.decorator'
import { CurrentUser } from '../../../common/auth/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../../common/auth/guards/jwt-auth.guard'
import { AuthService } from './auth.service'
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  changePasswordSchema,
  refreshTokenSchema,
  logoutSchema,
  type RegisterDto,
  type LoginDto,
  type ForgotPasswordDto,
  type ResetPasswordDto,
  type VerifyEmailDto,
  type ResendVerificationDto,
  type ChangePasswordDto,
  type RefreshTokenDto,
  type LogoutDto,
} from './dto/auth.dto'
import type { AuthUser } from '../../../common/auth/interfaces/auth.interface'

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const tokens = await this.auth.register(body, { ip, userAgent: userAgent ?? 'unknown' })
    return { data: { tokens } }
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const tokens = await this.auth.login(body, { ip, userAgent: userAgent ?? 'unknown' })
    return { data: { tokens } }
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: RefreshTokenDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const tokens = await this.auth.refresh(body.refreshToken, { ip, userAgent: userAgent ?? 'unknown' })
    return { data: { tokens } }
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Body(new ZodValidationPipe(logoutSchema)) body: LogoutDto,
    @CurrentUser() user: AuthUser,
  ) {
    await this.auth.logout(body.refreshToken, body.logoutAll, user.id, user.sessionId)
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async forgotPassword(@Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordDto) {
    await this.auth.forgotPassword(body.email)
    return { data: { message: 'If an account exists, a reset link has been sent.' } }
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordDto,
  ) {
    await this.auth.resetPassword(body.token, body.password)
    return { data: { message: 'Password has been reset successfully.' } }
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body(new ZodValidationPipe(verifyEmailSchema)) body: VerifyEmailDto) {
    await this.auth.verifyEmail(body.token)
    return { data: { message: 'Email has been verified.' } }
  }

  @Public()
  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async resendVerification(@Body(new ZodValidationPipe(resendVerificationSchema)) body: ResendVerificationDto) {
    await this.auth.resendVerification(body.email)
    return { data: { message: 'If the account exists and is unverified, a new link has been sent.' } }
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordDto,
    @CurrentUser() user: AuthUser,
  ) {
    await this.auth.changePassword(user.id, body.currentPassword, body.newPassword)
    return { data: { message: 'Password changed successfully.' } }
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    const data = await this.auth.getMe(user.id)
    return { data }
  }
}
