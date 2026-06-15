export class ReportsError extends Error {
  readonly code: string
  readonly field: string | undefined
  constructor(message: string, code: string = 'REPORTS_ERROR', field?: string) {
    super(message)
    this.name = 'ReportsError'
    this.code = code
    this.field = field
  }
}

export class ReportNotFoundError extends ReportsError {
  constructor(id: string) { super(`Report '${id}' was not found`, 'REPORT_NOT_FOUND', 'id'); this.name = 'ReportNotFoundError' }
}

export class ReportRunNotFoundError extends ReportsError {
  constructor(id: string) { super(`Report run '${id}' was not found`, 'REPORT_RUN_NOT_FOUND', 'id'); this.name = 'ReportRunNotFoundError' }
}

export class ReportSnapshotNotFoundError extends ReportsError {
  constructor(id: string) { super(`Report snapshot '${id}' was not found`, 'REPORT_SNAPSHOT_NOT_FOUND', 'id'); this.name = 'ReportSnapshotNotFoundError' }
}

export class ReportValidationError extends ReportsError {
  constructor(message: string, field?: string) { super(message, 'REPORT_VALIDATION', field); this.name = 'ReportValidationError' }
}

export class ReportConflictError extends ReportsError {
  constructor(message: string, field?: string) { super(message, 'REPORT_CONFLICT', field); this.name = 'ReportConflictError' }
}

export class ReportStateError extends ReportsError {
  constructor(message: string, field?: string) { super(message, 'REPORT_STATE', field); this.name = 'ReportStateError' }
}
