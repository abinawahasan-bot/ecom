import { describe, expect, it } from 'vitest'
import { AnalyticsError, ConflictError, NotFoundError, ValidationError, normalizeAnalyticsError } from './analytics-errors'

describe('AnalyticsError', () => {
  it('serializes', () => {
    const e = new AnalyticsError('c', 'm', 422, 'p')
    expect(e.toJSON()).toEqual({ code: 'c', message: 'm', statusCode: 422, param: 'p' })
  })
  it('omits param', () => {
    const e = new AnalyticsError('x', 'y', 400)
    expect(e.toJSON()).toEqual({ code: 'x', message: 'y', statusCode: 400 })
  })
})
describe('specialized', () => {
  it('NotFound / Validation / Conflict', () => {
    expect(new NotFoundError('K', '1').statusCode).toBe(404)
    expect(new ValidationError('x').statusCode).toBe(400)
    expect(new ConflictError('x').statusCode).toBe(409)
  })
})
describe('normalize', () => {
  it('passes through / wraps', () => {
    expect(normalizeAnalyticsError(new ValidationError('x')).code).toBe('validation_error')
    expect(normalizeAnalyticsError(new Error('boom')).code).toBe('internal_error')
    expect(normalizeAnalyticsError(42).code).toBe('internal_error')
  })
})
