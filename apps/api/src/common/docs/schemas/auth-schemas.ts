import { z } from 'zod'
import { UuidSchema, EmailSchema, MoneyAmountSchema, CurrencySchema } from '../../validation/primitives'
import { OffsetPaginationInputSchema, CursorPaginationInputSchema } from '../../api/pagination'
import { OffsetPaginationResponseSchema, CursorPaginationResponseSchema } from './common-schemas'

export const AuthTokensSchema = z.object({
  accessToken: z.string().min(1).describe('JWT access token (HS256, 15 min)'),
  refreshToken: z.string().min(1).describe('Opaque refresh token (7d, or 30d with rememberMe)'),
  accessTokenExpiresAt: z.string().datetime({ offset: true }),
  refreshTokenExpiresAt: z.string().datetime({ offset: true }),
  tokenType: z.literal('Bearer'),
})

export const RegisterRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(12).max(128).describe('Min 12 chars, mixed case, digit, symbol.'),
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  acceptMarketing: z.boolean().optional().default(false),
  locale: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/).optional(),
  region: z.string().regex(/^[A-Z]{2}$/).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
})

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1),
  rememberMe: z.boolean().optional().default(false),
})

export const RefreshRequestSchema = z.object({
  refreshToken: z.string().min(1),
})

export const LogoutRequestSchema = z.object({
  refreshToken: z.string().min(1),
  logoutAll: z.boolean().optional().default(false),
})

export const ForgotPasswordRequestSchema = z.object({
  email: EmailSchema,
})

export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(12).max(128),
})

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(1),
})

export const ResendVerificationRequestSchema = z.object({
  email: EmailSchema,
})

export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12).max(128),
})

export const MeResponseSchema = z.object({
  id: UuidSchema,
  email: EmailSchema,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  emailVerified: z.boolean(),
  locale: z.string(),
  region: z.string(),
  currency: CurrencySchema,
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  identityProviders: z.array(z.enum(['email', 'google', 'apple', 'facebook'])),
  loyaltyTier: z.string().nullable(),
  createdAt: z.string().datetime({ offset: true }),
})

export const OrderResponseSchema = z.object({
  id: UuidSchema,
  number: z.string(),
  status: z.enum([
    'cart', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded',
  ]),
  currency: CurrencySchema,
  subtotal: MoneyAmountSchema,
  total: MoneyAmountSchema,
  placedAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
})

export const ProductResponseSchema = z.object({
  id: UuidSchema,
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  status: z.enum(['draft', 'active', 'archived']),
  makerId: UuidSchema.nullable(),
  categoryIds: z.array(UuidSchema),
  createdAt: z.string().datetime({ offset: true }),
})

export const ProductListResponseSchema = z.object({
  data: z.array(ProductResponseSchema),
  meta: z.object({
    requestId: z.string(),
    timestamp: z.string().datetime({ offset: true }),
    apiVersion: z.string(),
    pagination: OffsetPaginationResponseSchema,
  }),
})

export const OrderListResponseSchema = z.object({
  data: z.array(OrderResponseSchema),
  meta: z.object({
    requestId: z.string(),
    timestamp: z.string().datetime({ offset: true }),
    apiVersion: z.string(),
    pagination: CursorPaginationResponseSchema,
  }),
})

export {
  OffsetPaginationInputSchema,
  CursorPaginationInputSchema,
  OffsetPaginationResponseSchema,
  CursorPaginationResponseSchema,
}
