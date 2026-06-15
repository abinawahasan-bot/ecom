import { Module, OnModuleInit } from '@nestjs/common'
import { PassportModule } from '@nestjs/passport'
import { ThrottlerModule } from '@nestjs/throttler'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { NotificationModule } from '../notification/notification.module'
import { JwtAuthGuard } from '../../common/auth/guards/jwt-auth.guard'
import { JwtStrategy } from '../../common/auth/strategies/jwt.strategy'
import { RefreshTokenStrategy } from '../../common/auth/strategies/refresh.strategy'
import { OpenApiRouteRegistry } from '../../common/docs/openapi-routes'
import { registerAuthRoutes } from '../../common/docs/registrations/auth.registration'

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 3 },
      { name: 'medium', ttl: 10000, limit: 20 },
      { name: 'long', ttl: 60000, limit: 100 },
    ]),
    NotificationModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    RefreshTokenStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule implements OnModuleInit {
  constructor(private readonly registry: OpenApiRouteRegistry) {}

  onModuleInit(): void {
    registerAuthRoutes(this.registry)
  }
}
