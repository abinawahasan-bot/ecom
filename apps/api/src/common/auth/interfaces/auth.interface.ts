export type Role = 'super_admin' | 'admin' | 'manager' | 'staff' | 'customer'

export type AuthScope = 'customer' | 'admin'

export interface JwtPayload {
  sub: string
  scope: AuthScope
  roles: Role[]
  permissions: string[]
  sid: string
  iat: number
  exp: number
}

export interface RefreshTokenPayload {
  sub: string
  scope: AuthScope
  sid: string
  jti: string
  iat: number
  exp: number
}

export interface OneTimeTokenPayload {
  sub: string
  scope: AuthScope
  purpose: 'email_verification' | 'password_reset' | 'magic_link'
  iat: number
  exp: number
  jti: string
}

export interface AuthUser {
  id: string
  email: string
  scope: AuthScope
  roles: Role[]
  permissions: string[]
  sessionId: string
  emailVerified: boolean
  status: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: Date
  refreshTokenExpiresAt: Date
  tokenType: 'Bearer'
}

export interface RegisterRequest {
  email: string
  password: string
  firstName?: string
  lastName?: string
  acceptMarketing?: boolean
  locale?: string
  region?: string
  currency?: string
}

export interface LoginRequest {
  email: string
  password: string
  rememberMe?: boolean
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  password: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface VerifyEmailRequest {
  token: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}
