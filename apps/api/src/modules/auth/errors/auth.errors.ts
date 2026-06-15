export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400,
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor(message = 'Invalid email or password') {
    super(message, 'invalid_credentials', 401)
  }
}

export class EmailAlreadyExistsError extends AuthError {
  constructor(email: string) {
    super(`An account with email ${email} already exists`, 'email_already_exists', 409)
  }
}

export class EmailNotVerifiedError extends AuthError {
  constructor() {
    super('Email address is not verified. Check your inbox for the verification link.', 'email_not_verified', 403)
  }
}

export class AccountLockedError extends AuthError {
  constructor(lockedUntil: Date) {
    super(
      `Account is temporarily locked until ${lockedUntil.toISOString()} due to too many failed attempts.`,
      'account_locked',
      423,
    )
  }
}

export class AccountSuspendedError extends AuthError {
  constructor() {
    super('This account has been suspended. Please contact support.', 'account_suspended', 403)
  }
}

export class AccountClosedError extends AuthError {
  constructor() {
    super('This account has been closed.', 'account_closed', 403)
  }
}

export class InvalidTokenError extends AuthError {
  constructor(message = 'Invalid or expired token') {
    super(message, 'invalid_token', 401)
  }
}

export class TokenExpiredError extends AuthError {
  constructor() {
    super('Token has expired. Please request a new one.', 'token_expired', 401)
  }
}

export class PasswordTooWeakError extends AuthError {
  constructor(requirements: string[]) {
    super(`Password does not meet requirements: ${requirements.join(', ')}`, 'password_too_weak', 422)
  }
}

export class TooManyRequestsError extends AuthError {
  constructor(retryAfter: number) {
    super(`Too many requests. Try again in ${retryAfter} seconds.`, 'too_many_requests', 429)
  }
}
