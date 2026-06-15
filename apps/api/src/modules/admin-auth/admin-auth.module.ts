import { Module } from '@nestjs/common'
import { PassportModule } from '@nestjs/passport'
import { ThrottlerModule } from '@nestjs/throttler'
import { AdminAuthController } from './admin-auth.controller'
import { AdminAuthService } from './admin-auth.service'
import { AdminJwtStrategy } from '../../common/auth/strategies/admin-jwt.strategy'
import { AdminJwtAuthGuard } from '../../common/auth/guards/admin-jwt-auth.guard'

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'admin-jwt' }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 3 },
      { name: 'long', ttl: 60000, limit: 30 },
    ]),
  ],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminJwtStrategy, AdminJwtAuthGuard],
  exports: [AdminAuthService],
})
export class AdminAuthModule {}
