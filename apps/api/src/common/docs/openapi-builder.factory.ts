import {
  OpenApiBuilder,
  ApiErrorSchema,
  ApiErrorEnvelopeSchema,
  ApiFieldErrorSchema,
  ApiMetaSchema,
  ApiPaginationSchema,
  ApiRateLimitSchema,
  ApiDeprecationSchema,
} from './openapi'

export function createBaseOpenApiBuilder(): OpenApiBuilder {
  const builder = new OpenApiBuilder({
    title: 'Meridian API',
    version: '1.0.0',
    description: 'Meridian is a curated ecommerce platform. This is the public REST API.',
    termsOfService: 'https://meridian.example.com/legal/terms',
    contact: { name: 'Meridian Developer Support', email: 'api@meridian.example.com' },
    license: { name: 'Proprietary', url: 'https://meridian.example.com/legal/license' },
    'x-logo': { url: 'https://meridian.example.com/brand/logo.svg', backgroundColor: '#FAFAF7', altText: 'Meridian' },
  })
  return builder
    .addServer({ url: 'https://api.meridian.example.com', description: 'Production' })
    .addServer({ url: 'https://api.staging.meridian.example.com', description: 'Staging' })
    .addServer({ url: 'http://localhost:4000', description: 'Local development' })
    .addSecurityScheme('BearerAuth', {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'HS256 access token. Acquired via POST /v1/auth/login or /v1/auth/refresh.',
    })
    .addSecurityScheme('CustomerCookie', {
      type: 'apiKey',
      in: 'cookie',
      name: 'mdn_at',
      description: 'Customer access token cookie (preferred for browser flows).',
    })
    .addSecurityScheme('AdminBearer', {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Admin scope token. Acquired via POST /v1/admin/auth/login.',
    })
    .addSecurityScheme('WebhookSignature', {
      type: 'apiKey',
      in: 'header',
      name: 'X-Meridian-Signature',
      description: 'HMAC SHA-256 signature for incoming webhooks.',
    })
    .setDefaultSecurity({ BearerAuth: [] })
    .addSchema('ApiMeta', ApiMetaSchema)
    .addSchema('ApiPagination', ApiPaginationSchema)
    .addSchema('ApiRateLimit', ApiRateLimitSchema)
    .addSchema('ApiDeprecation', ApiDeprecationSchema)
    .addSchema('ApiError', ApiErrorSchema)
    .addSchema('ApiErrorEnvelope', ApiErrorEnvelopeSchema)
    .addSchema('ApiFieldError', ApiFieldErrorSchema)
    .addTag({ name: 'Auth', description: 'Customer authentication, registration, password reset, and email verification.' })
    .addTag({ name: 'Admin', description: 'Admin user authentication and 2FA management.' })
    .addTag({ name: 'Catalog', description: 'Products, variants, categories, makers, and collections.' })
    .addTag({ name: 'Search', description: 'Search and discovery.' })
    .addTag({ name: 'Cart', description: 'Shopping cart operations.' })
    .addTag({ name: 'Checkout', description: 'Checkout, payment, and order placement.' })
    .addTag({ name: 'Orders', description: 'Order history, tracking, and returns.' })
    .addTag({ name: 'Account', description: 'Customer profile, addresses, and preferences.' })
    .addTag({ name: 'Wishlist', description: 'Customer wishlist management.' })
    .addTag({ name: 'Reviews', description: 'Product reviews and ratings.' })
    .addTag({ name: 'Loyalty', description: 'Loyalty program and rewards.' })
    .addTag({ name: 'Notifications', description: 'In-app and email notification inbox.' })
    .addTag({ name: 'Webhooks', description: 'Outgoing webhooks for partners and integrators.' })
    .addTag({ name: 'Health', description: 'Service health and readiness.' })
}
