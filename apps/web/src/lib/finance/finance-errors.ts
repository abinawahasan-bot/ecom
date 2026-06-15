export class FinanceError extends Error {
  readonly code: string
  readonly field: string | undefined
  constructor(message: string, code: string = 'FINANCE_ERROR', field?: string) {
    super(message)
    this.name = 'FinanceError'
    this.code = code
    this.field = field
  }
}

export class FinanceValidationError extends FinanceError {
  constructor(message: string, field?: string) { super(message, 'FINANCE_VALIDATION', field); this.name = 'FinanceValidationError' }
}

export class FinanceConflictError extends FinanceError {
  constructor(message: string, field?: string) { super(message, 'FINANCE_CONFLICT', field); this.name = 'FinanceConflictError' }
}

export class FinanceStateError extends FinanceError {
  constructor(message: string, field?: string) { super(message, 'FINANCE_STATE', field); this.name = 'FinanceStateError' }
}

export class FinanceNotFoundError extends FinanceError {
  constructor(resource: string, id: string) { super(`${resource} '${id}' was not found`, 'FINANCE_NOT_FOUND', 'id'); this.name = 'FinanceNotFoundError' }
}
