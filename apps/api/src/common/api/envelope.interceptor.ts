import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common'
import { Observable, of } from 'rxjs'
import { map, switchMap } from 'rxjs/operators'
import type { Request, Response } from 'express'
import {
  getRequestContext,
  getRequestContextOrThrow,
} from './request-context'
import type {
  ApiSuccessEnvelope,
  ApiMeta,
  ApiPagination,
} from './envelope'
import { getApiEnvelopeMeta } from './envelope.decorator'
import { setRateLimitHeaders } from './rate-limit.util'

interface EnvelopeOptions {
  pagination?: ApiPagination
  skip?: boolean
}

@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp()
    const req = http.getRequest<Request & { envelopeOptions?: EnvelopeOptions }>()
    const res = http.getResponse<Response>()
    const reflectorOptions = getApiEnvelopeMeta(context.getHandler(), context.getClass())
    const options: EnvelopeOptions = { ...reflectorOptions, ...(req.envelopeOptions ?? {}) }

    setRateLimitHeaders(res, getRequestContext())

    return next.handle().pipe(
      switchMap(value => {
        if (options.skip) return of(value)
        if (value === undefined || value === null) {
          return of(this.wrap(null, options))
        }
        if (typeof value === 'object' && value !== null && 'data' in value && 'meta' in value) {
          return of(value)
        }
        return of(this.wrap(value, options))
      }),
      map(value => value as unknown),
    )
  }

  private wrap(data: unknown, options: EnvelopeOptions): ApiSuccessEnvelope<unknown> {
    const ctx = (() => {
      try {
        return getRequestContextOrThrow()
      } catch {
        return undefined
      }
    })()

    const meta: ApiMeta = {
      requestId: ctx?.requestId ?? 'unknown',
      timestamp: new Date().toISOString(),
      apiVersion: '1',
      ...(ctx?.traceparent ? { traceId: ctx.traceparent } : {}),
      ...(options.pagination ? { pagination: options.pagination } : {}),
    }
    return { data, meta }
  }
}
