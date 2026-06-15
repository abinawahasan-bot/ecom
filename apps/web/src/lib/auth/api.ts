import { api, setAuthCookies, clearAuthCookies, type ApiError } from '@/lib/api-client'
import type {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  ChangePasswordInput,
  VerifyEmailInput,
  ResendVerificationInput,
} from './schemas'

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
  refreshTokenExpiresAt: string
  tokenType: string
}

export interface MeUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  emailVerified: boolean
  locale: string
  region: string
  currency: string
  roles: string[]
  permissions: string[]
  identityProviders: string[]
  loyaltyTier: string | null
  createdAt: string
}

export const authApi = {
  async login(input: LoginInput): Promise<AuthTokens> {
    const tokens = await api.post<AuthTokens>('/auth/login', input, { skipAuth: true })
    setAuthCookies(tokens)
    return tokens
  },

  async register(input: RegisterInput): Promise<AuthTokens> {
    const { confirmPassword: _omit, ...payload } = input
    void _omit
    const tokens = await api.post<AuthTokens>('/auth/register', payload, { skipAuth: true })
    setAuthCookies(tokens)
    return tokens
  },

  async logout(refreshToken: string, logoutAll = false): Promise<void> {
    await api.post<void>('/auth/logout', { refreshToken, logoutAll })
    clearAuthCookies()
  },

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokens = await api.post<AuthTokens>('/auth/refresh', { refreshToken }, { skipAuth: true })
    setAuthCookies(tokens)
    return tokens
  },

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    await api.post<{ message: string }>('/auth/forgot-password', input, { skipAuth: true })
  },

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const { confirmPassword: _omit, ...payload } = input
    void _omit
    await api.post<{ message: string }>('/auth/reset-password', payload, { skipAuth: true })
  },

  async verifyEmail(input: VerifyEmailInput): Promise<void> {
    await api.post<{ message: string }>('/auth/verify-email', input, { skipAuth: true })
  },

  async resendVerification(input: ResendVerificationInput): Promise<void> {
    await api.post<{ message: string }>('/auth/resend-verification', input, { skipAuth: true })
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    const { confirmPassword: _omit, ...payload } = input
    void _omit
    await api.post<{ message: string }>('/auth/change-password', payload)
  },

  async me(): Promise<MeUser> {
    return api.get<MeUser>('/auth/me')
  },
}

export type { ApiError }
