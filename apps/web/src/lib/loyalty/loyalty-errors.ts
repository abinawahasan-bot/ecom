export class LoyaltyError extends Error {
  code: string
  param: string | undefined
  statusCode: number

  constructor(code: string, message: string, statusCode: number, param?: string) {
    super(message)
    this.name = 'LoyaltyError'
    this.code = code
    this.param = param
    this.statusCode = statusCode
  }

  toJSON(): { code: string; message: string; param?: string; statusCode: number } {
    return this.param !== undefined
      ? { code: this.code, message: this.message, param: this.param, statusCode: this.statusCode }
      : { code: this.code, message: this.message, statusCode: this.statusCode }
  }
}

export class NotFoundError extends LoyaltyError {
  constructor(resource: string, id: string) {
    super('not_found', `${resource} '${id}' was not found`, 404, id)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends LoyaltyError {
  constructor(message: string, param?: string) {
    super('validation_error', message, 400, param)
    this.name = 'ValidationError'
  }
}

export class ConflictError extends LoyaltyError {
  constructor(message: string, param?: string) {
    super('conflict', message, 409, param)
    this.name = 'ConflictError'
  }
}

export class InsufficientPointsError extends LoyaltyError {
  constructor(required: number, available: number) {
    super(
      'insufficient_points',
      `Insufficient points: ${required} required, ${available} available`,
      422,
      'pointsBalance',
    )
    this.name = 'InsufficientPointsError'
  }
}

export class RewardUnavailableError extends LoyaltyError {
  constructor(reason: string, param?: string) {
    super('reward_unavailable', reason, 422, param)
    this.name = 'RewardUnavailableError'
  }
}

export class TierRequiredError extends LoyaltyError {
  constructor(required: string, current: string) {
    super(
      'tier_required',
      `Tier '${required}' required, current tier is '${current}'`,
      403,
      'tier',
    )
    this.name = 'TierRequiredError'
  }
}

export class RedemptionStateError extends LoyaltyError {
  constructor(from: string, to: string) {
    super(
      'invalid_state_transition',
      `Cannot transition redemption from '${from}' to '${to}'`,
      409,
      'status',
    )
    this.name = 'RedemptionStateError'
  }
}

export class DuplicateError extends LoyaltyError {
  constructor(resource: string, field: string) {
    super('duplicate', `${resource} with this ${field} already exists`, 409, field)
    this.name = 'DuplicateError'
  }
}

export function normalizeLoyaltyError(err: unknown): {
  code: string
  message: string
  param?: string
  statusCode: number
} {
  if (err instanceof LoyaltyError) {
    return err.toJSON()
  }
  if (err instanceof Error) {
    return { code: 'internal_error', message: err.message, statusCode: 500 }
  }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
