import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common'
import { Observable, tap, catchError, throwError } from 'rxjs'
import { Request } from 'express'

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP')

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>()
    const method = req.method
    const url = req.originalUrl ?? req.url
    const start = Date.now()
    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - start
        this.logger.log(`${method} ${url} ${duration}ms`)
      }),
      catchError(err => {
        const duration = Date.now() - start
        this.logger.warn(`${method} ${url} ${duration}ms ERR ${err instanceof Error ? err.message : 'unknown'}`)
        return throwError(() => err)
      }),
    )
  }
}
