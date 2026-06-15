import { describe, expect, it } from 'vitest'
import { BlogError, ConflictError, DuplicateError, InvalidStateTransitionError, NotFoundError, ValidationError, normalizeBlogError } from './blog-errors'

describe('BlogError', () => {
  it('serializes with code, message, statusCode, param, meta', () => {
    const err = new BlogError('custom', 'msg', 418, 'foo', { x: 1 })
    expect(err.code).toBe('custom')
    expect(err.message).toBe('msg')
    expect(err.statusCode).toBe(418)
    expect(err.param).toBe('foo')
    expect(err.meta).toEqual({ x: 1 })
    expect(err.toJSON()).toEqual({ code: 'custom', message: 'msg', statusCode: 418, param: 'foo', meta: { x: 1 } })
  })

  it('omits undefined param/meta in JSON', () => {
    const err = new BlogError('x', 'y', 400)
    expect(err.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})

describe('specialized errors', () => {
  it('NotFoundError returns 404', () => {
    const err = new NotFoundError('Post', 'p1')
    expect(err.statusCode).toBe(404)
    expect(err.code).toBe('not_found')
    expect(err.param).toBe('p1')
  })

  it('ValidationError returns 400', () => {
    const err = new ValidationError('bad', 'name')
    expect(err.statusCode).toBe(400)
    expect(err.code).toBe('validation_error')
  })

  it('ConflictError returns 409', () => {
    const err = new ConflictError('taken', 'id')
    expect(err.statusCode).toBe(409)
  })

  it('DuplicateError returns 409', () => {
    const err = new DuplicateError('Post', 'slug')
    expect(err.statusCode).toBe(409)
    expect(err.message).toContain('slug')
  })

  it('InvalidStateTransitionError returns 409 with status param', () => {
    const err = new InvalidStateTransitionError('archived', 'published')
    expect(err.statusCode).toBe(409)
    expect(err.param).toBe('status')
  })
})

describe('normalizeBlogError', () => {
  it('passes through BlogError instances', () => {
    const err = new ValidationError('bad', 'x')
    const out = normalizeBlogError(err)
    expect(out.code).toBe('validation_error')
  })

  it('wraps generic errors as 500 internal_error', () => {
    const out = normalizeBlogError(new Error('boom'))
    expect(out.code).toBe('internal_error')
    expect(out.statusCode).toBe(500)
  })

  it('wraps non-Error values', () => {
    const out = normalizeBlogError('weird')
    expect(out.code).toBe('internal_error')
    expect(out.statusCode).toBe(500)
  })
})
