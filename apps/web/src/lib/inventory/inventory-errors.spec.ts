import { describe, expect, it } from 'vitest'
import { normalizeInventoryError, NotFoundError, ValidationError, ConflictError, InvalidStateTransitionError } from './inventory-errors'

describe('inventory-errors', () => {
  it('NotFoundError', () => {
    const e = new NotFoundError('X', 'id1')
    expect(e.code).toBe('not_found')
    expect(e.statusCode).toBe(404)
    expect(e.param).toBe('id1')
    expect(e.message).toContain('X')
    const n = normalizeInventoryError(e)
    expect(n.statusCode).toBe(404)
  })
  it('ValidationError', () => {
    const e = new ValidationError('bad', 'foo')
    expect(e.code).toBe('validation_error')
    expect(e.statusCode).toBe(400)
    const n = normalizeInventoryError(e)
    expect(n.statusCode).toBe(400)
  })
  it('ConflictError', () => {
    const e = new ConflictError('dup', 'id')
    expect(e.code).toBe('conflict')
    expect(e.statusCode).toBe(409)
  })
  it('InvalidStateTransitionError', () => {
    const e = new InvalidStateTransitionError('a', 'b')
    expect(e.code).toBe('invalid_state_transition')
    expect(e.statusCode).toBe(409)
  })
  it('normalize generic Error', () => {
    const n = normalizeInventoryError(new Error('boom'))
    expect(n.code).toBe('internal_error')
    expect(n.statusCode).toBe(500)
  })
  it('normalize unknown', () => {
    const n = normalizeInventoryError('x')
    expect(n.statusCode).toBe(500)
  })
})
