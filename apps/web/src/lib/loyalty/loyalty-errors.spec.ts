import { describe, expect, it } from 'vitest'
import {
  ConflictError,
  DuplicateError,
  InsufficientPointsError,
  LoyaltyError,
  NotFoundError,
  RedemptionStateError,
  RewardUnavailableError,
  TierRequiredError,
  ValidationError,
  normalizeLoyaltyError,
} from './loyalty-errors'

describe('LoyaltyError', () => {
  it('captures code, message, statusCode, param', () => {
    const err = new LoyaltyError('test', 'test message', 418, 'field')
    expect(err.code).toBe('test')
    expect(err.message).toBe('test message')
    expect(err.statusCode).toBe(418)
    expect(err.param).toBe('field')
  })

  it('toJSON includes param when defined', () => {
    const err = new LoyaltyError('test', 'msg', 400, 'x')
    expect(err.toJSON()).toEqual({ code: 'test', message: 'msg', param: 'x', statusCode: 400 })
  })

  it('toJSON omits param when undefined', () => {
    const err = new LoyaltyError('test', 'msg', 500)
    expect(err.toJSON()).toEqual({ code: 'test', message: 'msg', statusCode: 500 })
  })
})

describe('NotFoundError', () => {
  it('formats message with resource and id', () => {
    const err = new NotFoundError('Reward', 'rwd-1')
    expect(err.code).toBe('not_found')
    expect(err.statusCode).toBe(404)
    expect(err.message).toBe("Reward 'rwd-1' was not found")
    expect(err.param).toBe('rwd-1')
  })
})

describe('ValidationError', () => {
  it('has 400 status and param', () => {
    const err = new ValidationError('Invalid', 'email')
    expect(err.code).toBe('validation_error')
    expect(err.statusCode).toBe(400)
    expect(err.param).toBe('email')
  })
})

describe('ConflictError', () => {
  it('has 409 status', () => {
    const err = new ConflictError('Duplicate', 'code')
    expect(err.code).toBe('conflict')
    expect(err.statusCode).toBe(409)
  })
})

describe('InsufficientPointsError', () => {
  it('has 422 status and helpful message', () => {
    const err = new InsufficientPointsError(500, 100)
    expect(err.code).toBe('insufficient_points')
    expect(err.statusCode).toBe(422)
    expect(err.message).toContain('500')
    expect(err.message).toContain('100')
  })
})

describe('RewardUnavailableError', () => {
  it('has 422 status', () => {
    const err = new RewardUnavailableError('Out of stock', 'stock')
    expect(err.code).toBe('reward_unavailable')
    expect(err.statusCode).toBe(422)
  })
})

describe('TierRequiredError', () => {
  it('formats message with required and current tier', () => {
    const err = new TierRequiredError('gold', 'bronze')
    expect(err.code).toBe('tier_required')
    expect(err.statusCode).toBe(403)
    expect(err.message).toContain('gold')
    expect(err.message).toContain('bronze')
  })
})

describe('RedemptionStateError', () => {
  it('formats message with from/to', () => {
    const err = new RedemptionStateError('fulfilled', 'pending')
    expect(err.code).toBe('invalid_state_transition')
    expect(err.statusCode).toBe(409)
  })
})

describe('DuplicateError', () => {
  it('has 409 status', () => {
    const err = new DuplicateError('Reward', 'code')
    expect(err.code).toBe('duplicate')
    expect(err.statusCode).toBe(409)
    expect(err.param).toBe('code')
  })
})

describe('normalizeLoyaltyError', () => {
  it('returns toJSON for LoyaltyError instances', () => {
    const err = new NotFoundError('Reward', 'rwd-1')
    expect(normalizeLoyaltyError(err)).toEqual(err.toJSON())
  })

  it('returns 500 for generic Error', () => {
    const err = new Error('boom')
    expect(normalizeLoyaltyError(err)).toEqual({ code: 'internal_error', message: 'boom', statusCode: 500 })
  })

  it('returns 500 for unknown', () => {
    expect(normalizeLoyaltyError('string error')).toEqual({ code: 'internal_error', message: 'Unknown error', statusCode: 500 })
  })
})
