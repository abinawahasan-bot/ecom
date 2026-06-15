import { Global, Module } from '@nestjs/common'
import { OpenApiRouteRegistry } from './openapi-routes'
import { OpenApiBuilder, ApiErrorSchema, ApiErrorEnvelopeSchema, ApiFieldErrorSchema, ApiMetaSchema, ApiPaginationSchema, ApiRateLimitSchema, ApiDeprecationSchema } from './openapi'
import { createBaseOpenApiBuilder } from './openapi-builder.factory'

@Global()
@Module({
  providers: [
    OpenApiRouteRegistry,
    {
      provide: 'OPENAPI_BUILDER_FACTORY',
      useFactory: () => createBaseOpenApiBuilder,
    },
  ],
  exports: [OpenApiRouteRegistry, 'OPENAPI_BUILDER_FACTORY'],
})
export class DocsModule {}
