import { describe, expect, it } from 'vitest'
import {
  CatalogError,
  ConflictError,
  DuplicateError,
  NotFoundError,
  PreferenceNotFoundError,
  RecommendationError,
  SegmentInUseError,
  SlotInactiveError,
  StrategyUnavailableError,
  ValidationError,
  normalizeRecommendationError,
} from './recommendation-errors'

describe('RecommendationError base class', () => {
  it('captures code, message, param, and status code', () => {
    const e = new RecommendationError('test_code', 'A test error', 418, 'someField')
    expect(e.code).toBe('test_code')
    expect(e.message).toBe('A test error')
    expect(e.param).toBe('someField')
    expect(e.statusCode).toBe(418)
  })

  it('toJSON includes param when present', () => {
    const e = new RecommendationError('test', 'msg', 400, 'p')
    expect(e.toJSON()).toEqual({ code: 'test', message: 'msg', param: 'p', statusCode: 400 })
  })

  it('toJSON omits param when absent', () => {
    const e = new RecommendationError('test', 'msg', 500)
    expect(e.toJSON()).toEqual({ code: 'test', message: 'msg', statusCode: 500 })
  })
})

describe('NotFoundError', () => {
  it('uses 404 and not_found code', () => {
    const e = new NotFoundError('Segment', 'seg_1')
    expect(e.code).toBe('not_found')
    expect(e.statusCode).toBe(404)
    expect(e.param).toBe('seg_1')
    expect(e.message).toContain('Segment')
  })
})

describe('ValidationError', () => {
  it('uses 400 and validation_error code', () => {
    const e = new ValidationError('Invalid name', 'name')
    expect(e.code).toBe('validation_error')
    expect(e.statusCode).toBe(400)
    expect(e.param).toBe('name')
  })
})

describe('ConflictError', () => {
  it('uses 409 and conflict code', () => {
    const e = new ConflictError('Version mismatch', 'version')
    expect(e.code).toBe('conflict')
    expect(e.statusCode).toBe(409)
  })
})

describe('DuplicateError', () => {
  it('uses 409 and duplicate code', () => {
    const e = new DuplicateError('Segment', 'code')
    expect(e.code).toBe('duplicate')
    expect(e.statusCode).toBe(409)
    expect(e.param).toBe('code')
  })
})

describe('StrategyUnavailableError', () => {
  it('uses 422 and strategy_unavailable code', () => {
    const e = new StrategyUnavailableError('hybrid', 'no data')
    expect(e.code).toBe('strategy_unavailable')
    expect(e.statusCode).toBe(422)
    expect(e.message).toContain('hybrid')
  })
})

describe('CatalogError', () => {
  it('uses 422 and catalog_error code', () => {
    const e = new CatalogError('Catalog empty', 'catalog')
    expect(e.code).toBe('catalog_error')
    expect(e.statusCode).toBe(422)
  })
})

describe('PreferenceNotFoundError', () => {
  it('uses 404 and preference_not_found code', () => {
    const e = new PreferenceNotFoundError('cust_1')
    expect(e.code).toBe('preference_not_found')
    expect(e.statusCode).toBe(404)
  })
})

describe('SegmentInUseError', () => {
  it('uses 409 and segment_in_use code', () => {
    const e = new SegmentInUseError('SEG-VIP', 12)
    expect(e.code).toBe('segment_in_use')
    expect(e.statusCode).toBe(409)
    expect(e.message).toContain('VIP')
  })
})

describe('SlotInactiveError', () => {
  it('uses 422 and slot_inactive code', () => {
    const e = new SlotInactiveError('HPS-001')
    expect(e.code).toBe('slot_inactive')
    expect(e.statusCode).toBe(422)
  })
})

describe('normalizeRecommendationError', () => {
  it('returns RecommendationError as JSON', () => {
    const e = new NotFoundError('Segment', 'seg_1')
    expect(normalizeRecommendationError(e)).toEqual({
      code: 'not_found',
      message: expect.stringContaining('Segment'),
      param: 'seg_1',
      statusCode: 404,
    })
  })

  it('wraps generic Error as internal_error 500', () => {
    const result = normalizeRecommendationError(new Error('boom'))
    expect(result).toEqual({ code: 'internal_error', message: 'boom', statusCode: 500 })
  })

  it('wraps unknown values as internal_error', () => {
    const result = normalizeRecommendationError('something')
    expect(result.code).toBe('internal_error')
    expect(result.statusCode).toBe(500)
  })
})
