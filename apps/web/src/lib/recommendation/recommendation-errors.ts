export class RecommendationError extends Error {
  code: string
  param: string | undefined
  statusCode: number
  meta: Record<string, string | number | boolean | undefined> | undefined

  constructor(
    code: string,
    message: string,
    statusCode: number,
    param?: string,
    meta?: Record<string, string | number | boolean | undefined>,
  ) {
    super(message)
    this.name = 'RecommendationError'
    this.code = code
    this.param = param
    this.statusCode = statusCode
    this.meta = meta
  }

  toJSON(): {
    code: string
    message: string
    param?: string
    statusCode: number
    meta?: Record<string, string | number | boolean | undefined>
  } {
    const out: {
      code: string
      message: string
      param?: string
      statusCode: number
      meta?: Record<string, string | number | boolean | undefined>
    } = { code: this.code, message: this.message, statusCode: this.statusCode }
    if (this.param !== undefined) out.param = this.param
    if (this.meta !== undefined) out.meta = this.meta
    return out
  }
}

export class NotFoundError extends RecommendationError {
  constructor(resource: string, id: string) {
    super('not_found', `${resource} '${id}' was not found`, 404, id)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends RecommendationError {
  constructor(message: string, param?: string) {
    super('validation_error', message, 400, param)
    this.name = 'ValidationError'
  }
}

export class ConflictError extends RecommendationError {
  constructor(message: string, param?: string) {
    super('conflict', message, 409, param)
    this.name = 'ConflictError'
  }
}

export class DuplicateError extends RecommendationError {
  constructor(resource: string, field: string) {
    super('duplicate', `${resource} with this ${field} already exists`, 409, field)
    this.name = 'DuplicateError'
  }
}

export class StrategyUnavailableError extends RecommendationError {
  constructor(strategy: string, reason: string) {
    super('strategy_unavailable', `Recommendation strategy '${strategy}' is unavailable: ${reason}`, 422, 'strategy')
    this.name = 'StrategyUnavailableError'
  }
}

export class CatalogError extends RecommendationError {
  constructor(reason: string, param?: string) {
    super('catalog_error', reason, 422, param)
    this.name = 'CatalogError'
  }
}

export class PreferenceNotFoundError extends RecommendationError {
  constructor(customerId: string) {
    super('preference_not_found', `No preference profile exists for customer '${customerId}'`, 404, 'customerId')
    this.name = 'PreferenceNotFoundError'
  }
}

export class SegmentInUseError extends RecommendationError {
  constructor(segmentCode: string, memberCount: number) {
    super(
      'segment_in_use',
      `Segment '${segmentCode}' cannot be removed because it has ${memberCount} members`,
      409,
      'segmentId',
    )
    this.name = 'SegmentInUseError'
  }
}

export class SlotInactiveError extends RecommendationError {
  constructor(slotCode: string) {
    super('slot_inactive', `Homepage slot '${slotCode}' is not active`, 422, 'slotId')
    this.name = 'SlotInactiveError'
  }
}

export function normalizeRecommendationError(err: unknown): {
  code: string
  message: string
  param?: string
  statusCode: number
  meta?: Record<string, string | number | boolean | undefined>
} {
  if (err instanceof RecommendationError) {
    return err.toJSON()
  }
  if (err instanceof Error) {
    return { code: 'internal_error', message: err.message, statusCode: 500 }
  }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
