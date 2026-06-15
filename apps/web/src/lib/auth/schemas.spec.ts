import { describe, it, expect } from 'vitest'
import {
  passwordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from './schemas'

describe('passwordSchema', () => {
  it.each([
    'short1!',
    'NoNumber!',
    'alllowercase123!',
    'ALLUPPERCASE123!',
    'NoSpecialChar123',
  ])('rejects %s', password => {
    const result = passwordSchema.safeParse(password)
    expect(result.success).toBe(false)
  })

  it('accepts a strong password', () => {
    const result = passwordSchema.safeParse('Strong-Pass-1!xyz')
    expect(result.success).toBe(true)
  })

  it('rejects passwords over 128 characters', () => {
    const longPassword = 'A1a!' + 'x'.repeat(130)
    const result = passwordSchema.safeParse(longPassword)
    expect(result.success).toBe(false)
  })
})

describe('loginSchema', () => {
  it('normalizes email to lowercase and trims whitespace', () => {
    const result = loginSchema.safeParse({ email: '  USER@Example.COM  ', password: 'pw' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.email).toBe('user@example.com')
  })

  it('rejects invalid email', () => {
    const result = loginSchema.safeParse({ email: 'not-an-email', password: 'pw' })
    expect(result.success).toBe(false)
  })
})

describe('registerSchema', () => {
  it('requires password === confirmPassword', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: 'Strong-Pass-1!',
      confirmPassword: 'Different-Pass-1!',
    })
    expect(result.success).toBe(false)
  })

  it('accepts valid input', () => {
    const result = registerSchema.safeParse({
      email: 'a@b.com',
      password: 'Strong-Pass-1!',
      confirmPassword: 'Strong-Pass-1!',
      firstName: 'Casey',
    })
    expect(result.success).toBe(true)
  })
})

describe('resetPasswordSchema', () => {
  it('requires a token', () => {
    const result = resetPasswordSchema.safeParse({ token: '', password: 'Strong-Pass-1!', confirmPassword: 'Strong-Pass-1!' })
    expect(result.success).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  it('rejects when new password matches current', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Same-Pass-1!',
      newPassword: 'Same-Pass-1!',
      confirmPassword: 'Same-Pass-1!',
    })
    expect(result.success).toBe(false)
  })
})
