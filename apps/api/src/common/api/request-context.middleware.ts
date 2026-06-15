import { Injectable, NestMiddleware, Logger } from '@nestjs/common'
import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID, randomBytes } from 'node:crypto'
import { NextFunction, Request, Response } from 'express'
import { runWithContext, type RequestContextStore } from './request-context'

const REQUEST_ID_HEADER = 'x-request-id'
const CORRELATION_ID_HEADER = 'x-correlation-id'
const TRACE_PARENT_HEADER = 'traceparent'
const TRACE_STATE_HEADER = 'tracestate'
const W3C_TRACE_ID_LENGTH = 32
const W3C_SPAN_ID_LENGTH = 16
const W3C_TRACE_VERSION = '00'

const TRACE_ID_PATTERN = /^[0-9a-f]{2}-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestContextMiddleware.name)

  use(req: Request, res: Response, next: NextFunction): void {
    const incomingRequestId = this.readHeader(req, REQUEST_ID_HEADER)
    const incomingCorrelationId = this.readHeader(req, CORRELATION_ID_HEADER)
    const traceparent = this.readHeader(req, TRACE_PARENT_HEADER)
    const tracestate = this.readHeader(req, TRACE_STATE_HEADER)

    const requestId = this.normalizeId(incomingRequestId) ?? randomUUID()
    const correlationId = this.normalizeId(incomingCorrelationId) ?? requestId
    const traceId = traceparent && TRACE_ID_PATTERN.test(traceparent) ? traceparent : this.buildTraceparent()
    const spanId = randomBytes(W3C_SPAN_ID_LENGTH).toString('hex')

    const ctx: RequestContextStore = {
      requestId,
      correlationId,
      traceparent: traceId,
      spanId,
      ...(tracestate ? { tracestate } : {}),
      method: req.method,
      path: this.normalizePath(req.originalUrl ?? req.url ?? ''),
      ip: this.clientIp(req),
      userAgent: req.headers['user-agent'] ?? null,
      startedAt: Date.now(),
      auth: null,
    }

    res.setHeader('X-Request-Id', requestId)
    res.setHeader('X-Correlation-Id', correlationId)
    res.setHeader('traceparent', traceId)
    res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id,X-Correlation-Id,traceparent,RateLimit-Limit,RateLimit-Remaining,RateLimit-Reset,Retry-After')

    runWithContext(ctx, () => next())
  }

  private readHeader(req: Request, name: string): string | undefined {
    const v = req.headers[name]
    if (typeof v === 'string' && v.length > 0) return v
    if (Array.isArray(v) && v.length > 0) return v[0]!
    return undefined
  }

  private normalizeId(value: string | undefined): string | null {
    if (!value) return null
    const trimmed = value.trim()
    if (trimmed.length === 0 || trimmed.length > 200) return null
    if (!/^[A-Za-z0-9._\-:]+$/.test(trimmed)) return null
    return trimmed
  }

  private buildTraceparent(): string {
    const traceId = randomBytes(W3C_TRACE_ID_LENGTH / 2).toString('hex')
    const spanId = randomBytes(W3C_SPAN_ID_LENGTH / 2).toString('hex')
    return `${W3C_TRACE_VERSION}-${traceId}-${spanId}-01`
  }

  private normalizePath(raw: string): string {
    const qIndex = raw.indexOf('?')
    return qIndex === -1 ? raw : raw.slice(0, qIndex)
  }

  private clientIp(req: Request): string {
    const xff = req.headers['x-forwarded-for']
    if (typeof xff === 'string' && xff.length > 0) {
      const first = xff.split(',')[0]!.trim()
      if (first.length > 0) return first
    }
    return req.ip ?? req.socket.remoteAddress ?? 'unknown'
  }
}

export const REQUEST_CONTEXT_ALS = new AsyncLocalStorage<RequestContextStore>()

declare module 'express' {
  interface Request {
    requestId?: string
    correlationId?: string
  }
}
