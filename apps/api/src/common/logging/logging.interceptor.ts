import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common'
import { Observable, tap, catchError, throwError } from 'rxjs'
import type { Request, Response } from 'express'
import { AppLoggerService } from './app-logger.service'
import { getRequestContext } from '../api/request-context'

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: AppLoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp()
    const req = http.getRequest<Request>()
    const res = http.getResponse<Response>()
    const ctx = getRequestContext()
    const startNs = process.hrtime.bigint()
    const start = Date.now()
    const requestLogger = this.logger.child({
      method: req.method,
      path: ctx?.path ?? req.url,
      ip: ctx?.ip ?? req.ip,
      userAgent: ctx?.userAgent ?? req.headers['user-agent'],
    })

    return this.logger.run(requestLogger, () =>
      next.handle().pipe(
        tap(() => {
          const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000
          requestLogger.info(
            {
              msg: `${req.method} ${req.originalUrl ?? req.url} ${res.statusCode} ${durationMs.toFixed(2)}ms`,
              event: 'http.response',
              status: res.statusCode,
              durationMs,
              contentLength: res.getHeader('content-length') ?? null,
            },
          )
          void start
        }),
        catchError(err => {
          const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000
          requestLogger.error({
            msg: `${req.method} ${req.originalUrl ?? req.url} ERR ${durationMs.toFixed(2)}ms`,
            event: 'http.response',
            status: res.statusCode,
            durationMs,
            err: err instanceof Error
              ? { name: err.name, message: err.message, code: (err as { code?: string }).code, stack: err.stack }
              : err,
          })
          return throwError(() => err)
        }),
      ),
    )
  }
}

export const _ = Logger
