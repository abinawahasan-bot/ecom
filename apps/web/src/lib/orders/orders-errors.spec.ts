import { describe, expect, it } from 'vitest'
import { ConflictError, InvalidStateTransitionError, NotFoundError, OrdersError, ValidationError, normalizeOrdersError } from './orders-errors'

describe('OrdersError', () => {
  it('serializes', () => { expect(new OrdersError('c', 'm', 422, 'p').toJSON()).toEqual({ code: 'c', message: 'm', statusCode: 422, param: 'p' }) })
  it('omits param', () => { expect(new OrdersError('x', 'y', 400).toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 }) })
})
describe('specialized', () => {
  it('NotFound / Validation / Conflict / InvalidTransition', () => {
    expect(new NotFoundError('O', '1').statusCode).toBe(404)
    expect(new ValidationError('x').statusCode).toBe(400)
    expect(new ConflictError('x').statusCode).toBe(409)
    const e = new InvalidStateTransitionError('cart', 'delivered')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('status')
  })
})
describe('normalize', () => {
  it('passes through / wraps', () => {
    expect(normalizeOrdersError(new ValidationError('x')).code).toBe('validation_error')
    expect(normalizeOrdersError(new Error('boom')).code).toBe('internal_error')
    expect(normalizeOrdersError(42).code).toBe('internal_error')
  })
})
