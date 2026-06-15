import { describe, expect, it } from 'vitest'
import { BannerError, ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError, normalizeBannerError } from './banner-errors'

describe('BannerError', () => {
  it('serializes with all fields', () => {
    const err = new BannerError('custom', 'msg', 422, 'p', { x: 1 })
    expect(err.toJSON()).toEqual({ code: 'custom', message: 'msg', statusCode: 422, param: 'p', meta: { x: 1 } })
  })
  it('omits undefined', () => {
    const err = new BannerError('x', 'y', 400)
    expect(err.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})

describe('specialized errors', () => {
  it('NotFoundError returns 404', () => {
    const e = new NotFoundError('Banner', 'b1')
    expect(e.statusCode).toBe(404)
    expect(e.param).toBe('b1')
  })
  it('ValidationError returns 400', () => {
    expect(new ValidationError('bad').statusCode).toBe(400)
  })
  it('ConflictError returns 409', () => {
    expect(new ConflictError('x').statusCode).toBe(409)
  })
  it('InvalidStateTransitionError returns 409 with status param', () => {
    const e = new InvalidStateTransitionError('active', 'draft')
    expect(e.param).toBe('status')
  })
})

describe('normalizeBannerError', () => {
  it('passes through BannerError', () => {
    const out = normalizeBannerError(new ValidationError('x'))
    expect(out.code).toBe('validation_error')
  })
  it('wraps generic errors as 500', () => {
    const out = normalizeBannerError(new Error('boom'))
    expect(out.code).toBe('internal_error')
  })
  it('wraps non-Error values', () => {
    const out = normalizeBannerError(42)
    expect(out.code).toBe('internal_error')
  })
})
