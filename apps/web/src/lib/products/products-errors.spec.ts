import { describe, expect, it } from 'vitest'
import { ConflictError, InvalidStateTransitionError, NotFoundError, ProductsError, ValidationError, normalizeProductsError } from './products-errors'

describe('ProductsError', () => {
  it('serializes', () => { expect(new ProductsError('c', 'm', 422, 'p').toJSON()).toEqual({ code: 'c', message: 'm', statusCode: 422, param: 'p' }) })
  it('omits param', () => { expect(new ProductsError('x', 'y', 400).toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 }) })
})
describe('specialized', () => {
  it('NotFound / Validation / Conflict / InvalidTransition', () => {
    expect(new NotFoundError('P', '1').statusCode).toBe(404)
    expect(new ValidationError('x').statusCode).toBe(400)
    expect(new ConflictError('x').statusCode).toBe(409)
    const e = new InvalidStateTransitionError('draft', 'discontinued')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('status')
  })
})
describe('normalize', () => {
  it('passes through / wraps', () => {
    expect(normalizeProductsError(new ValidationError('x')).code).toBe('validation_error')
    expect(normalizeProductsError(new Error('boom')).code).toBe('internal_error')
    expect(normalizeProductsError(42).code).toBe('internal_error')
  })
})
