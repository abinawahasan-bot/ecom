import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { RequestContextMiddleware } from './request-context.middleware'
import { ContentNegotiationMiddleware } from './content-negotiation.middleware'
import { IdempotencyMiddleware } from './idempotency.middleware'

@Global()
@Module({
  providers: [
    RequestContextMiddleware,
    ContentNegotiationMiddleware,
    IdempotencyMiddleware,
  ],
  exports: [
    RequestContextMiddleware,
    ContentNegotiationMiddleware,
    IdempotencyMiddleware,
  ],
})
export class ApiMiddlewareModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(RequestContextMiddleware, ContentNegotiationMiddleware, IdempotencyMiddleware)
      .forRoutes('*')
  }
}
