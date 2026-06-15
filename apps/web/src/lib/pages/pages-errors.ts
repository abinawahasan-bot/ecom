export class PagesError extends Error {
  code: string
  param: string | undefined
  statusCode: number
  constructor(code: string, message: string, statusCode: number, param?: string) {
    super(message)
    this.name = 'PagesError'
    this.code = code
    this.param = param
    this.statusCode = statusCode
  }
  toJSON(): { code: string; message: string; param?: string; statusCode: number } {
    const out: { code: string; message: string; statusCode: number; param?: string } = { code: this.code, message: this.message, statusCode: this.statusCode }
    if (this.param !== undefined) out.param = this.param
    return out
  }
}
export class NotFoundError extends PagesError { constructor(resource: string, id: string) { super('not_found', `${resource} '${id}' was not found`, 404, id); this.name = 'NotFoundError' } }
export class ValidationError extends PagesError { constructor(message: string, param?: string) { super('validation_error', message, 400, param); this.name = 'ValidationError' } }
export class ConflictError extends PagesError { constructor(message: string, param?: string) { super('conflict', message, 409, param); this.name = 'ConflictError' } }
export class InvalidStateTransitionError extends PagesError { constructor(from: string, to: string) { super('invalid_state_transition', `Cannot transition from '${from}' to '${to}'`, 409, 'status'); this.name = 'InvalidStateTransitionError' } }

export function normalizePagesError(err: unknown): { code: string; message: string; param?: string; statusCode: number } {
  if (err instanceof PagesError) return err.toJSON()
  if (err instanceof Error) return { code: 'internal_error', message: err.message, statusCode: 500 }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
