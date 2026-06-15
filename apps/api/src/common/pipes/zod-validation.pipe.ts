import {
  PipeTransform,
  ArgumentMetadata,
  Injectable,
  Logger,
} from '@nestjs/common'
import { ZodError, ZodIssue, ZodTypeAny } from 'zod'
import { ValidationError } from '../errors/domain-errors'

export interface ZodValidationOptions {
  transform?: boolean
  whitelist?: boolean
  errorMessage?: string
  abortEarly?: boolean
}

export interface ZodFieldError {
  path: string
  code: string
  message: string
  expected?: string
  received?: unknown
  keys?: string[]
}

@Injectable()
export class ZodValidationPipe<T extends ZodTypeAny = ZodTypeAny> implements PipeTransform {
  private readonly logger = new Logger(ZodValidationPipe.name)
  private readonly coerceTransform: boolean
  private readonly whitelist: boolean
  private readonly errorMessage: string
  private readonly abortEarly: boolean

  constructor(
    private readonly schema: T,
    options: ZodValidationOptions = {},
  ) {
    this.coerceTransform = options.transform ?? true
    this.whitelist = options.whitelist ?? true
    this.errorMessage = options.errorMessage ?? ''
    this.abortEarly = options.abortEarly ?? false
  }

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === 'custom') return value
    const result = this.schema.safeParse(value)
    if (!result.success) {
      const issues = this.abortEarly ? [result.error.issues[0]!] : result.error.issues
      const errors = issues.map(issue => this.toFieldError(issue))
      throw new ValidationError(this.errorMessage !== '' ? this.errorMessage : 'Validation failed', {
        errors,
        ...(metadata.type ? { source: metadata.type } : {}),
      })
    }
    return this.coerceTransform ? result.data : value
  }

  private toFieldError(issue: ZodIssue): ZodFieldError {
    const error: ZodFieldError = {
      path: issue.path.join('.'),
      code: issue.code,
      message: issue.message,
    }
    if (issue.code === 'invalid_type' && 'expected' in issue) {
      const t = issue as ZodIssue & { expected?: string; received?: unknown }
      if (t.expected !== undefined) error.expected = t.expected
      if (t.received !== undefined) error.received = t.received
    }
    if (issue.code === 'unrecognized_keys' && 'keys' in issue) {
      const t = issue as ZodIssue & { keys?: string[] }
      if (t.keys) error.keys = t.keys
    }
    return error
  }
}

export { ZodError }
