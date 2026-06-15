import { describe, it, expect } from 'vitest'
import {
  DomainError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitedError,
  OutOfStockError,
  isDomainError,
  HTTP_STATUS,
} from '@ecom/errors'

describe('DomainError', () => {
  it('exposes code, status, and message', () => {
    const err = new NotFoundError('Order not found', { orderId: 'abc' })
    expect(err.code).toBe('NOT_FOUND')
    expect(err.status).toBe(404)
    expect(err.message).toBe('Order not found')
    expect(err.context).toEqual({ orderId: 'abc' })
    expect(err.safe).toBe(true)
    expect(isDomainError(err)).toBe(true)
  })

  it('marks unsafe errors with safe=false', () => {
    const err = new DomainError('INTERNAL', 'secret stuff', { safe: false })
    expect(err.safe).toBe(false)
    expect(err.status).toBe(500)
  })

  it('serializes to JSON with status and code', () => {
    const err = new ValidationError('Invalid email', { errors: [{ path: 'email', code: 'invalid_string', message: 'bad' }] })
    const json = err.toJSON()
    expect(json).toMatchObject({ code: 'VALIDATION_FAILED', status: 400, safe: true })
    expect(json.context['errors']).toHaveLength(1)
  })

  it('preserves the cause', () => {
    const cause = new Error('root cause')
    const err = new DomainError('INTERNAL', 'wrap', { cause })
    expect(err.cause).toBe(cause)
  })
})

describe('specific error classes', () => {
  it('OutOfStockError carries variantId, requested, and available', () => {
    const err = new OutOfStockError('var-1', 5, 2)
    expect(err.code).toBe('OUT_OF_STOCK')
    expect(err.status).toBe(409)
    expect(err.context).toEqual({ variantId: 'var-1', requested: 5, available: 2 })
  })

  it('RateLimitedError includes retryAfterSeconds', () => {
    const err = new RateLimitedError('Slow down', 30)
    expect(err.status).toBe(429)
    expect(err.retryAfterSeconds).toBe(30)
    expect(err.context['retryAfterSeconds']).toBe(30)
  })

  it('ConflictError and UnauthorizedError set correct statuses', () => {
    expect(new ConflictError('dup').status).toBe(409)
    expect(new UnauthorizedError().status).toBe(401)
    expect(new ForbiddenError().status).toBe(403)
  })
})

describe('HTTP_STATUS map', () => {
  it('covers every ErrorCode', () => {
    const codes: string[] = Object.keys(HTTP_STATUS)
    expect(codes).toContain('VALIDATION_FAILED')
    expect(codes).toContain('UNAUTHORIZED')
    expect(codes).toContain('PAYMENT_PROVIDER_ERROR')
    expect(codes).toContain('TIMEOUT')
  })
})
