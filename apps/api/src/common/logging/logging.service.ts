import { Injectable, Inject, Optional } from '@nestjs/common'
import { AppLoggerService } from './app-logger.service'
import { getRequestContext } from '../api/request-context'

export interface LogTimer {
  readonly label: string
  readonly start: number
  stop(extra?: Record<string, unknown>): number
}

@Injectable()
export class LoggingService {
  constructor(@Optional() @Inject(AppLoggerService) private readonly logger: AppLoggerService) {}

  startTimer(label: string, context: Record<string, unknown> = {}): LogTimer {
    const start = process.hrtime.bigint()
    this.logger.debug({ msg: `timer.start:${label}`, event: 'timer.start', label, ...context })
    return {
      label,
      start: Number(start),
      stop: (extra?: Record<string, unknown>) => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000
        this.logger.info({
          msg: `timer.end:${label}`,
          event: 'timer.end',
          label,
          durationMs: Number(durationMs.toFixed(3)),
          ...context,
          ...(extra ?? {}),
        })
        return durationMs
      },
    }
  }

  business(event: string, payload: Record<string, unknown> = {}): void {
    const ctx = getRequestContext()
    this.logger.info({
      msg: `business.${event}`,
      event: `business.${event}`,
      ...(ctx?.auth
        ? ctx.auth.scope === 'service'
          ? { 'auth.scope': ctx.auth.scope, 'auth.serviceName': ctx.auth.serviceName }
          : { 'auth.scope': ctx.auth.scope, 'auth.userId': ctx.auth.userId }
        : {}),
      ...payload,
    })
  }

  security(event: string, payload: Record<string, unknown> = {}): void {
    this.logger.warn({
      msg: `security.${event}`,
      event: `security.${event}`,
      ...payload,
    })
  }

  audit(event: string, payload: Record<string, unknown> = {}): void {
    this.logger.info({
      msg: `audit.${event}`,
      event: `audit.${event}`,
      ...payload,
    })
  }

  integration(provider: string, operation: string, payload: Record<string, unknown> = {}, level: 'info' | 'warn' | 'error' = 'info'): void {
    this.logger[level]({
      msg: `integration.${provider}.${operation}`,
      event: 'integration',
      provider,
      operation,
      ...payload,
    })
  }

  performance(metric: string, value: number, unit: string, payload: Record<string, unknown> = {}): void {
    this.logger.info({
      msg: `perf.${metric}`,
      event: 'metric',
      metric,
      value,
      unit,
      ...payload,
    })
  }
}
