import { Injectable, OnModuleInit, OnModuleDestroy, LoggerService } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import pino, { type Logger as PinoLogger, type LoggerOptions } from 'pino'
import { AsyncLocalStorage } from 'node:async_hooks'
import { getRequestContext } from '../api/request-context'

const REDACT_PATHS = [
  'password',
  '*.password',
  'passwordHash',
  '*.passwordHash',
  'token',
  '*.token',
  'accessToken',
  '*.accessToken',
  'refreshToken',
  '*.refreshToken',
  'jwt',
  '*.jwt',
  'secret',
  '*.secret',
  'apiKey',
  '*.apiKey',
  'authorization',
  'headers.authorization',
  'headers.cookie',
  'cookie',
  '*.cookie',
  'email',
  '*.email',
  'phone',
  '*.phone',
  'firstName',
  '*.firstName',
  'lastName',
  '*.lastName',
  'address',
  '*.address',
  'line1',
  '*.line1',
  'line2',
  '*.line2',
  'cardNumber',
  '*.cardNumber',
  'cvv',
  '*.cvv',
  'ssn',
  '*.ssn',
  'taxId',
  '*.taxId',
  'birthDate',
  '*.birthDate',
  '*.street',
  '*.city',
  '*.postalCode',
  '*.country',
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
]

@Injectable()
export class AppLoggerService implements LoggerService, OnModuleInit, OnModuleDestroy {
  private root!: PinoLogger
  private readonly additionalRedact: string[]
  private readonly logStorage = new AsyncLocalStorage<{ logger: PinoLogger }>()

  constructor(private readonly config: ConfigService) {
    this.additionalRedact = config.get<string>('LOG_REDACT_EXTRA', '').split(',').map(s => s.trim()).filter(Boolean)
  }

  onModuleInit(): void {
    const isProduction = this.config.get<string>('NODE_ENV') === 'production'
    const level = this.config.get<string>('LOG_LEVEL', isProduction ? 'info' : 'debug')
    const service = this.config.get<string>('SERVICE_NAME', 'meridian-api')
    const version = this.config.get<string>('SERVICE_VERSION', '0.0.0')
    const environment = this.config.get<string>('NODE_ENV', 'development')
    const pretty = !isProduction && this.config.get<string>('LOG_PRETTY', 'true') === 'true'

    const options: LoggerOptions = {
      name: service,
      level,
      base: { service, version, environment, pid: undefined, hostname: undefined },
      redact: { paths: [...REDACT_PATHS, ...this.additionalRedact], censor: '[REDACTED]', remove: false },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level: label => ({ level: label }),
        bindings: bindings => ({ ...bindings, pid: undefined, hostname: undefined }),
      },
    }

    if (pretty) {
      try {
        const transport = pino.transport({
          target: 'pino-pretty',
          options: { translateTime: 'HH:MM:ss.l', singleLine: true, ignore: 'pid,hostname,service,version,environment' },
        })
        this.root = pino(options, transport)
      } catch {
        this.root = pino(options)
      }
    } else {
      this.root = pino(options)
    }
  }

  async onModuleDestroy(): Promise<void> {
    await new Promise<void>(resolve => this.root?.flush?.(() => resolve()))
    this.root = undefined as unknown as PinoLogger
  }

  get logger(): PinoLogger {
    const scoped = this.logStorage.getStore()?.logger
    if (scoped) return scoped
    const ctx = getRequestContext()
    if (!ctx) return this.root
    return this.root.child({
      requestId: ctx.requestId,
      correlationId: ctx.correlationId,
      traceId: ctx.traceparent,
      spanId: ctx.spanId,
      ...(ctx.auth
        ? ctx.auth.scope === 'service'
          ? { 'auth.scope': ctx.auth.scope, 'auth.serviceName': ctx.auth.serviceName }
          : { 'auth.scope': ctx.auth.scope, 'auth.userId': ctx.auth.userId }
        : {}),
    })
  }

  child(bindings: Record<string, unknown>): PinoLogger {
    return this.logger.child(bindings)
  }

  run<T>(logger: PinoLogger, fn: () => T): T {
    return this.logStorage.run({ logger }, fn)
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.info(this.stringify(message), ...optionalParams)
  }

  info(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.info(this.formatOptional(message, optionalParams))
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.error(this.formatOptional(message, optionalParams))
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.warn(this.formatOptional(message, optionalParams))
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.debug(this.formatOptional(message, optionalParams))
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.trace(this.formatOptional(message, optionalParams))
  }

  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.logger.fatal(this.formatOptional(message, optionalParams))
  }

  setLogLevels?(): void {
    // NestJS Logger interface compatibility; level is configured at construction.
  }

  private formatOptional(message: unknown, params: unknown[]): Record<string, unknown> {
    if (params.length === 0) {
      if (typeof message === 'string') return { msg: message }
      if (message instanceof Error) {
        return { err: this.serializeError(message), msg: message.message }
      }
      if (typeof message === 'object' && message !== null) return message as Record<string, unknown>
      return { msg: this.stringify(message) }
    }
    const [context, trace] = params
    const out: Record<string, unknown> = {}
    if (typeof context === 'string') out['context'] = context
    if (trace !== undefined) out['trace'] = trace
    if (message instanceof Error) {
      out['err'] = this.serializeError(message)
      out['msg'] = message.message
    } else if (typeof message === 'string') {
      out['msg'] = message
    } else if (typeof message === 'object' && message !== null) {
      Object.assign(out, message as Record<string, unknown>)
    } else {
      out['msg'] = this.stringify(message)
    }
    return out
  }

  private serializeError(err: Error): Record<string, unknown> {
    const out: Record<string, unknown> = {
      name: err.name,
      message: err.message,
      stack: err.stack,
    }
    if ('code' in err && typeof (err as { code: unknown }).code === 'string') {
      out['code'] = (err as { code: string }).code
    }
    if ('status' in err && typeof (err as { status: unknown }).status === 'number') {
      out['status'] = (err as { status: number }).status
    }
    if ('context' in err && typeof (err as { context: unknown }).context === 'object') {
      out['context'] = (err as { context: unknown }).context
    }
    if ('cause' in err) {
      const cause = (err as { cause: unknown }).cause
      if (cause instanceof Error) out['cause'] = this.serializeError(cause)
      else out['cause'] = cause
    }
    return out
  }

  private stringify(value: unknown): string {
    if (typeof value === 'string') return value
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
}
