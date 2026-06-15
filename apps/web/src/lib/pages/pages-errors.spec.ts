import { describe, expect, it } from 'vitest'
import { ConflictError, InvalidStateTransitionError, NotFoundError, PagesError, ValidationError, normalizePagesError } from './pages-errors'

describe('PagesError', () => {
  it('serializes with all fields', () => {
    const err = new PagesError('custom', 'msg', 422, 'p')
    expect(err.toJSON()).toEqual({ code: 'custom', message: 'msg', statusCode: 422, param: 'p' })
  })
  it('omits undefined param', () => {
    const err = new PagesError('x', 'y', 400)
    expect(err.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})

describe('specialized errors', () => {
  it('NotFoundError 404 with id', () => {
    const e = new NotFoundError('StaticPage', 'p1')
    expect(e.statusCode).toBe(404)
    expect(e.code).toBe('not_found')
    expect(e.param).toBe('p1')
  })
  it('ValidationError 400', () => {
    expect(new ValidationError('bad').statusCode).toBe(400)
  })
  it('ConflictError 409', () => {
    expect(new ConflictError('x').statusCode).toBe(409)
  })
  it('InvalidStateTransitionError 409 with status param', () => {
    const e = new InvalidStateTransitionError('draft', 'archived')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('status')
  })
})

describe('normalizePagesError', () => {
  it('passes through PagesError', () => {
    const out = normalizePagesError(new ValidationError('x'))
    expect(out.code).toBe('validation_error')
    expect(out.statusCode).toBe(400)
  })
  it('wraps generic errors as 500', () => {
    const out = normalizePagesError(new Error('boom'))
    expect(out.code).toBe('internal_error')
  })
  it('wraps non-Error values as 500', () => {
    const out = normalizePagesError(42)
    expect(out.code).toBe('internal_error')
  })
})
