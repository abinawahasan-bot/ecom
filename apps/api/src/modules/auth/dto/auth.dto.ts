import { z } from 'zod'

export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be at most 128 characters')
  .refine(p => /[A-Z]/.test(p), 'Password must contain at least one uppercase letter')
  .refine(p => /[a-z]/.test(p), 'Password must contain at least one lowercase letter')
  .refine(p => /\d/.test(p), 'Password must contain at least one digit')
  .refine(p => /[^\w\s]/.test(p), 'Password must contain at least one special character')

export const emailSchema = z
  .string()
  .email('Invalid email address')
  .max(254, 'Email address is too long')
  .transform(v => v.toLowerCase().trim())

export const localeSchema = z
  .string()
  .regex(/^[a-z]{2}(-[A-Z]{2})?$/, 'Invalid locale code')
  .default('en-US')

export const regionSchema = z
  .string()
  .length(2, 'Invalid region code')
  .transform(v => v.toUpperCase())
  .default('US')

export const currencySchema = z
  .string()
  .length(3, 'Invalid currency code')
  .transform(v => v.toUpperCase())
  .default('USD')

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  acceptMarketing: z.boolean().optional().default(false),
  locale: localeSchema.optional(),
  region: regionSchema.optional(),
  currency: currencySchema.optional(),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false),
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
})

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
})

export const resendVerificationSchema = z.object({
  email: emailSchema,
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
})

export const logoutSchema = z.object({
  refreshToken: z.string().min(1),
  logoutAll: z.boolean().optional().default(false),
})

export type RegisterDto = z.infer<typeof registerSchema>
export type LoginDto = z.infer<typeof loginSchema>
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>
export type VerifyEmailDto = z.infer<typeof verifyEmailSchema>
export type ResendVerificationDto = z.infer<typeof resendVerificationSchema>
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>
export type LogoutDto = z.infer<typeof logoutSchema>
