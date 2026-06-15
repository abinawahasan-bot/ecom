export class SeoError extends Error {
  public readonly code: string
  public readonly status: number
  public constructor(code: string, message: string, status = 400) {
    super(message)
    this.name = 'SeoError'
    this.code = code
    this.status = status
  }
}

export class RedirectNotFoundError extends SeoError {
  public constructor(id: string) {
    super('REDIRECT_NOT_FOUND', `Redirect ${id} not found`, 404)
  }
}

export class RedirectCycleError extends SeoError {
  public constructor(source: string, target: string) {
    super('REDIRECT_CYCLE', `Redirect ${source} → ${target} would create a cycle`, 422)
  }
}

export class MetaTooLongError extends SeoError {
  public constructor(field: string, max: number, actual: number) {
    super('META_TOO_LONG', `${field} is ${actual} chars (max ${max})`, 422)
  }
}

export function normalizeSeoError(err: unknown): { code: string; message: string; status: number } {
  if (err instanceof SeoError) {
    return { code: err.code, message: err.message, status: err.status }
  }
  if (err instanceof Error) {
    return { code: 'SEO_ERROR', message: err.message, status: 500 }
  }
  return { code: 'SEO_ERROR', message: String(err), status: 500 }
}
