import { describe, expect, it } from 'vitest'
import { ConflictError, FaqError, InvalidStateTransitionError, NotFoundError, ValidationError, normalizeFaqError } from './faq-errors'

describe('FaqError', () => {
  it('serializes with all fields', () => {
    const err = new FaqError('custom', 'msg', 422, 'p')
    expect(err.toJSON()).toEqual({ code: 'custom', message: 'msg', statusCode: 422, param: 'p' })
  })
  it('omits undefined param', () => {
    const err = new FaqError('x', 'y', 400)
    expect(err.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})

describe('specialized errors', () => {
  it('NotFoundError returns 404 with id as param', () => {
    const e = new NotFoundError('FaqItem', 'i1')
    expect(e.statusCode).toBe(404)
    expect(e.code).toBe('not_found')
    expect(e.param).toBe('i1')
  })
  it('ValidationError returns 400', () => {
    expect(new ValidationError('bad').statusCode).toBe(400)
  })
  it('ConflictError returns 409', () => {
    expect(new ConflictError('x').statusCode).toBe(409)
  })
  it('InvalidStateTransitionError returns 409 with status param', () => {
    const e = new InvalidStateTransitionError('draft', 'archived')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('status')
  })
})

describe('normalizeFaqError', () => {
  it('passes through FaqError', () => {
    const out = normalizeFaqError(new ValidationError('x'))
    expect(out.code).toBe('validation_error')
    expect(out.statusCode).toBe(400)
  })
  it('wraps generic errors as 500', () => {
    const out = normalizeFaqError(new Error('boom'))
    expect(out.code).toBe('internal_error')
  })
  it('wraps non-Error values as 500', () => {
    const out = normalizeFaqError(42)
    expect(out.code).toBe('internal_error')
  })
})
