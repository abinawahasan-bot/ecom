export class FulfillmentError extends Error {
  code: string
  param: string | undefined
  statusCode: number

  constructor(code: string, message: string, statusCode: number, param?: string) {
    super(message)
    this.name = 'FulfillmentError'
    this.code = code
    this.param = param
    this.statusCode = statusCode
  }

  toJSON(): { code: string; message: string; param?: string } {
    const out: { code: string; message: string; param?: string } = { code: this.code, message: this.message }
    if (this.param !== undefined) out.param = this.param
    return out
  }
}

export class NotFoundError extends FulfillmentError {
  constructor(resource: string, id: string) {
    super('not_found', `${resource} '${id}' was not found`, 404)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends FulfillmentError {
  constructor(message: string, param?: string) {
    super('validation_error', message, 400, param)
    this.name = 'ValidationError'
  }
}

export class ConflictError extends FulfillmentError {
  constructor(message: string, code = 'conflict') {
    super(code, message, 409)
    this.name = 'ConflictError'
  }
}

export class InvalidStateTransitionError extends FulfillmentError {
  constructor(from: string, to: string, entity: string) {
    super(
      'invalid_state_transition',
      `Cannot transition ${entity} from '${from}' to '${to}'`,
      409,
    )
    this.name = 'InvalidStateTransitionError'
  }
}

export class PolicyViolationError extends FulfillmentError {
  constructor(message: string) {
    super('policy_violation', message, 422)
    this.name = 'PolicyViolationError'
  }
}

export function normalizeFulfillmentError(err: unknown): { code: string; message: string; param?: string; statusCode: number } {
  if (err instanceof FulfillmentError) {
    return { code: err.code, message: err.message, ...(err.param !== undefined ? { param: err.param } : {}), statusCode: err.statusCode }
  }
  if (err instanceof Error) {
    return { code: 'internal_error', message: err.message, statusCode: 500 }
  }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
