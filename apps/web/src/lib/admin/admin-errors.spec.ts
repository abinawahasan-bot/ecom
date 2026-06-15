import { describe, expect, it } from 'vitest'
import { AdminError, ConflictError, ForbiddenError, NotFoundError, ValidationError, normalizeAdminError } from './admin-errors'

describe('AdminError', () => {
  it('serializes with all fields', () => {
    const e = new AdminError('c', 'm', 422, 'p')
    expect(e.toJSON()).toEqual({ code: 'c', message: 'm', statusCode: 422, param: 'p' })
  })
  it('omits undefined param', () => {
    const e = new AdminError('x', 'y', 400)
    expect(e.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})

describe('specialized errors', () => {
  it('NotFoundError 404 with id', () => {
    const e = new NotFoundError('User', 'u1')
    expect(e.statusCode).toBe(404)
    expect(e.code).toBe('not_found')
    expect(e.param).toBe('u1')
  })
  it('ValidationError 400', () => {
    expect(new ValidationError('bad').statusCode).toBe(400)
  })
  it('ConflictError 409', () => {
    expect(new ConflictError('x').statusCode).toBe(409)
  })
  it('ForbiddenError 403', () => {
    expect(new ForbiddenError('x').statusCode).toBe(403)
  })
})

describe('normalizeAdminError', () => {
  it('passes through AdminError', () => {
    const out = normalizeAdminError(new ValidationError('x'))
    expect(out.code).toBe('validation_error')
    expect(out.statusCode).toBe(400)
  })
  it('wraps generic errors as 500', () => {
    const out = normalizeAdminError(new Error('boom'))
    expect(out.code).toBe('internal_error')
  })
  it('wraps non-Error values as 500', () => {
    const out = normalizeAdminError(42)
    expect(out.code).toBe('internal_error')
  })
})
