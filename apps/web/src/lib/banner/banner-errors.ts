export class BannerError extends Error {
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
    this.name = 'BannerError'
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
    const out: { code: string; message: string; statusCode: number; param?: string; meta?: Record<string, string | number | boolean | undefined> } = {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
    }
    if (this.param !== undefined) out.param = this.param
    if (this.meta !== undefined) out.meta = this.meta
    return out
  }
}

export class NotFoundError extends BannerError {
  constructor(resource: string, id: string) {
    super('not_found', `${resource} '${id}' was not found`, 404, id)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends BannerError {
  constructor(message: string, param?: string) {
    super('validation_error', message, 400, param)
    this.name = 'ValidationError'
  }
}

export class ConflictError extends BannerError {
  constructor(message: string, param?: string) {
    super('conflict', message, 409, param)
    this.name = 'ConflictError'
  }
}

export class InvalidStateTransitionError extends BannerError {
  constructor(from: string, to: string) {
    super('invalid_state_transition', `Cannot transition from '${from}' to '${to}'`, 409, 'status')
    this.name = 'InvalidStateTransitionError'
  }
}

export function normalizeBannerError(err: unknown): {
  code: string
  message: string
  param?: string
  statusCode: number
  meta?: Record<string, string | number | boolean | undefined>
} {
  if (err instanceof BannerError) return err.toJSON()
  if (err instanceof Error) return { code: 'internal_error', message: err.message, statusCode: 500 }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
