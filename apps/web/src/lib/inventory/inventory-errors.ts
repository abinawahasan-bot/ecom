export class InventoryError extends Error { code: string; param: string | undefined; statusCode: number; constructor(code: string, message: string, statusCode: number, param?: string) { super(message); this.name = 'InventoryError'; this.code = code; this.param = param; this.statusCode = statusCode } }
export class NotFoundError extends InventoryError { constructor(resource: string, id: string) { super('not_found', `${resource} '${id}' was not found`, 404, id); this.name = 'NotFoundError' } }
export class ValidationError extends InventoryError { constructor(message: string, param?: string) { super('validation_error', message, 400, param); this.name = 'ValidationError' } }
export class ConflictError extends InventoryError { constructor(message: string, param?: string) { super('conflict', message, 409, param); this.name = 'ConflictError' } }
export class InvalidStateTransitionError extends InventoryError { constructor(from: string, to: string) { super('invalid_state_transition', `Cannot transition from '${from}' to '${to}'`, 409, 'status'); this.name = 'InvalidStateTransitionError' } }

export function normalizeInventoryError(e: unknown): { code: string; message: string; param?: string; statusCode: number } {
  if (e instanceof InventoryError) {
    const out: { code: string; message: string; statusCode: number; param?: string } = { code: e.code, message: e.message, statusCode: e.statusCode }
    if (e.param !== undefined) out.param = e.param
    return out
  }
  if (e instanceof Error) return { code: 'internal_error', message: e.message, statusCode: 500 }
  return { code: 'internal_error', message: 'Unknown error', statusCode: 500 }
}
