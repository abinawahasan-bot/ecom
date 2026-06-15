import { OpenApiRouteRegistry } from '../openapi-routes'
import { z } from 'zod'
import {
  RegisterRequestSchema,
  LoginRequestSchema,
  RefreshRequestSchema,
  LogoutRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  VerifyEmailRequestSchema,
  ResendVerificationRequestSchema,
  ChangePasswordRequestSchema,
  AuthTokensSchema,
  MeResponseSchema,
} from '../schemas/auth-schemas'
import { ErrorResponseSchema } from '../schemas/common-schemas'

const errorResponses = {
  '400': { description: 'Validation failed', schema: ErrorResponseSchema, example: { error: { code: 'VALIDATION_FAILED', message: 'Validation failed', status: 400, safe: true, errors: [{ path: 'email', code: 'invalid_string', message: 'Enter a valid email address' }], timestamp: '2026-01-01T00:00:00.000Z' }, meta: { requestId: 'req-1', timestamp: '2026-01-01T00:00:00.000Z', apiVersion: '1' } } },
  '401': { description: 'Authentication required', schema: ErrorResponseSchema },
  '403': { description: 'Account locked or suspended', schema: ErrorResponseSchema },
  '409': { description: 'Email already in use', schema: ErrorResponseSchema },
  '429': { description: 'Rate limit exceeded', schema: ErrorResponseSchema, headers: { 'Retry-After': { description: 'Seconds to wait before retrying', schema: z.number().int().min(1) } } },
  '500': { description: 'Internal server error', schema: ErrorResponseSchema },
}

const successEnvelope = (data: z.ZodTypeAny) => ({
  description: 'Success',
  schema: z.object({
    data,
    meta: z.object({
      requestId: z.string(),
      timestamp: z.string().datetime({ offset: true }),
      apiVersion: z.string(),
    }),
  }),
})

export function registerAuthRoutes(registry: OpenApiRouteRegistry): void {
  registry.register({
    method: 'post',
    path: '/v1/auth/register',
    operation: {
      tags: ['Auth'],
      summary: 'Register a new customer',
      description: 'Creates a new customer account, returns authentication tokens, and sends a verification email.',
      operationId: 'registerCustomer',
      body: { schema: RegisterRequestSchema, examples: { default: { value: { email: 'casey@example.com', password: 'a-strong-password-1!', firstName: 'Casey', acceptMarketing: true } } } },
      responses: {
        '201': successEnvelope(AuthTokensSchema),
        ...errorResponses,
      },
      codeSamples: [
        { lang: 'curl', source: 'curl -X POST https://api.meridian.example.com/v1/auth/register \\\n  -H "Content-Type: application/json" \\\n  -d \'{"email":"casey@example.com","password":"a-strong-password-1!"}\'' },
      ],
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/login',
    operation: {
      tags: ['Auth'],
      summary: 'Sign in',
      description: 'Authenticates a customer with email and password.',
      operationId: 'loginCustomer',
      body: { schema: LoginRequestSchema },
      responses: {
        '200': successEnvelope(AuthTokensSchema),
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/refresh',
    operation: {
      tags: ['Auth'],
      summary: 'Refresh tokens',
      description: 'Rotates the refresh token. Reuse of an old token revokes the entire token family.',
      operationId: 'refreshCustomerTokens',
      body: { schema: RefreshRequestSchema },
      responses: {
        '200': successEnvelope(AuthTokensSchema),
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/logout',
    operation: {
      tags: ['Auth'],
      summary: 'Sign out',
      description: 'Revokes the supplied refresh token. With `logoutAll`, revokes all sessions for the user.',
      operationId: 'logoutCustomer',
      body: { schema: LogoutRequestSchema },
      responses: {
        '204': { description: 'No content' },
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/forgot-password',
    operation: {
      tags: ['Auth'],
      summary: 'Request password reset',
      description: 'Always returns 202. Sends a reset email only if the account exists.',
      operationId: 'forgotPassword',
      body: { schema: ForgotPasswordRequestSchema },
      responses: {
        '202': { description: 'Accepted' },
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/reset-password',
    operation: {
      tags: ['Auth'],
      summary: 'Reset password',
      description: 'Verifies the one-time token, updates the password, and revokes all other sessions.',
      operationId: 'resetPassword',
      body: { schema: ResetPasswordRequestSchema },
      responses: {
        '200': successEnvelope(z.object({ message: z.string() })),
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/verify-email',
    operation: {
      tags: ['Auth'],
      summary: 'Verify email address',
      description: 'Consumes the verification token and marks the email as verified.',
      operationId: 'verifyEmail',
      body: { schema: VerifyEmailRequestSchema },
      responses: {
        '200': successEnvelope(z.object({ message: z.string() })),
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/resend-verification',
    operation: {
      tags: ['Auth'],
      summary: 'Resend verification email',
      operationId: 'resendVerification',
      body: { schema: ResendVerificationRequestSchema },
      responses: {
        '202': { description: 'Accepted' },
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'post',
    path: '/v1/auth/change-password',
    operation: {
      tags: ['Auth'],
      summary: 'Change password (authenticated)',
      operationId: 'changePassword',
      security: [{ BearerAuth: [] }, { CustomerCookie: [] }],
      body: { schema: ChangePasswordRequestSchema },
      responses: {
        '200': successEnvelope(z.object({ message: z.string() })),
        ...errorResponses,
      },
    },
  })

  registry.register({
    method: 'get',
    path: '/v1/auth/me',
    operation: {
      tags: ['Auth'],
      summary: 'Get current user',
      operationId: 'getCurrentUser',
      security: [{ BearerAuth: [] }, { CustomerCookie: [] }],
      responses: {
        '200': successEnvelope(MeResponseSchema),
        ...errorResponses,
      },
    },
  })
}
