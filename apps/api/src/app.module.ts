import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'

import { HealthModule } from './health/health.module'
import { PrismaModule } from './common/prisma/prisma.module'
import { CryptoModule } from './common/crypto/crypto.module'
import { AuthModule } from './modules/auth/auth.module'
import { AdminAuthModule } from './modules/admin-auth/admin-auth.module'
import { RbacModule } from './modules/rbac/rbac.module'
import { NotificationModule } from './modules/notification/notification.module'
import { AuditModule } from './modules/audit/audit.module'
import { ApiMiddlewareModule } from './common/api/api.module'
import { LoggingModule } from './common/logging/logging.module'
import { DocsModule } from './common/docs/docs.module'
import { ProductsModule } from './modules/products/products.module'
import { OrdersModule } from './modules/orders/orders.module'
import { CustomersModule } from './modules/customers/customers.module'
import { CartModule } from './modules/cart/cart.module'
import { PaymentsModule } from './modules/payments/payments.module'
import { FulfillmentModule } from './modules/fulfillment/fulfillment.module'
import { InventoryModule } from './modules/inventory/inventory.module'
import { ContentModule } from './modules/content/content.module'
import { FinanceModule } from './modules/finance/finance.module'
import { ReportsModule } from './modules/reports/reports.module'
import { LoyaltyModule } from './modules/loyalty/loyalty.module'
import { RecommendationsModule } from './modules/recommendations/recommendations.module'
import { AnalyticsModule } from './modules/analytics/analytics.module'
import { HealthController } from './health/health.controller'
import { DocsController } from './common/docs/docs.controller'
import { JwtAuthGuard } from './common/auth/guards/jwt-auth.guard'
import { GlobalExceptionFilter } from './common/filters/http-exception.filter'
import { LoggingInterceptor } from './common/logging/logging.interceptor'
import { EnvelopeInterceptor } from './common/api/envelope.interceptor'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
    }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 5 },
      { name: 'medium', ttl: 10000, limit: 50 },
      { name: 'long', ttl: 60000, limit: 300 },
    ]),
    LoggingModule,
    PrismaModule,
    CryptoModule,
    NotificationModule,
    AuditModule,
    RbacModule,
    ApiMiddlewareModule,
    DocsModule,
    AuthModule,
    AdminAuthModule,
    HealthModule,
    ProductsModule,
    OrdersModule,
    CustomersModule,
    CartModule,
    PaymentsModule,
    FulfillmentModule,
    InventoryModule,
    ContentModule,
    FinanceModule,
    ReportsModule,
    LoyaltyModule,
    RecommendationsModule,
    AnalyticsModule,
  ],
  controllers: [HealthController, DocsController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
  ],
})
export class AppModule {}
