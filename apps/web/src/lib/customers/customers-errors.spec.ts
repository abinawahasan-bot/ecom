import { describe, expect, it } from 'vitest'
import { ConflictError, CustomersError, InvalidStateTransitionError, NotFoundError, ValidationError, normalizeCustomersError } from './customers-errors'

describe('CustomersError', () => {
  it('serializes', () => { expect(new CustomersError('c', 'm', 422, 'p').toJSON()).toEqual({ code: 'c', message: 'm', statusCode: 422, param: 'p' }) })
  it('omits param', () => { expect(new CustomersError('x', 'y', 400).toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 }) })
})
describe('specialized', () => {
  it('NotFound / Validation / Conflict / InvalidTransition', () => {
    expect(new NotFoundError('C', '1').statusCode).toBe(404)
    expect(new ValidationError('x').statusCode).toBe(400)
    expect(new ConflictError('x').statusCode).toBe(409)
    const e = new InvalidStateTransitionError('pending', 'inactive')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('status')
  })
})
describe('normalize', () => {
  it('passes through / wraps', () => {
    expect(normalizeCustomersError(new ValidationError('x')).code).toBe('validation_error')
    expect(normalizeCustomersError(new Error('boom')).code).toBe('internal_error')
    expect(normalizeCustomersError(42).code).toBe('internal_error')
  })
})
