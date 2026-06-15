import { describe, it, expect, vi } from 'vitest'
import { firstValueFrom, of, lastValueFrom } from 'rxjs'
import { EnvelopeInterceptor } from './envelope.interceptor'
import { runWithContext, type RequestContextStore } from './request-context'
import type { ExecutionContext, CallHandler } from '@nestjs/common'
import type { Request, Response } from 'express'

const makeContext = (
  req: Partial<Request> & Record<string, unknown> = {},
  res: Partial<Response> & Record<string, unknown> = {},
  handler: Function = () => undefined,
  controller: Function = () => undefined,
): ExecutionContext => {
  const responseWithSetHeader = {
    setHeader: (() => res) as unknown as Response['setHeader'],
    ...res,
  }
  return {
    switchToHttp: () => ({
      getRequest: <T = Request>() => req as T,
      getResponse: <T = Response>() => responseWithSetHeader as T,
      getNext: <T = () => void>() => (() => undefined) as T,
    }),
    getHandler: () => handler,
    getClass: () => controller,
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({} as never),
    switchToWs: () => ({} as never),
    getType: () => 'http',
  } as unknown as ExecutionContext
}

const makeStore = (overrides: Partial<RequestContextStore> = {}): RequestContextStore => ({
  requestId: 'r',
  correlationId: 'c',
  traceparent: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
  spanId: 'b7ad6b7169203331',
  method: 'GET',
  path: '/v1/test',
  ip: '127.0.0.1',
  userAgent: 'test',
  startedAt: Date.now(),
  auth: null,
  ...overrides,
})

describe('EnvelopeInterceptor', () => {
  it('wraps a value in { data, meta }', () => {
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext()
    const handler: CallHandler = { handle: () => of({ id: '1' }) }
    const store = makeStore({ requestId: 'req-1' })
    let result: unknown
    runWithContext(store, () => {
      interceptor.intercept(ctx, handler).subscribe(v => { result = v })
    })
    expect(result).toEqual({
      data: { id: '1' },
      meta: expect.objectContaining({
        requestId: 'req-1',
        apiVersion: '1',
        traceId: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
        timestamp: expect.any(String),
      }),
    })
  })

  it('passes through already-enveloped data without re-wrapping', () => {
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext()
    const enveloped = { data: { x: 1 }, meta: { requestId: 'r', timestamp: 't', apiVersion: '1' } }
    const handler: CallHandler = { handle: () => of(enveloped) }
    let result: unknown
    runWithContext(makeStore(), () => {
      interceptor.intercept(ctx, handler).subscribe(v => { result = v })
    })
    expect(result).toBe(enveloped)
  })

  it('wraps null responses with data: null', () => {
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext()
    const handler: CallHandler = { handle: () => of(null) }
    let result: unknown
    runWithContext(makeStore(), () => {
      interceptor.intercept(ctx, handler).subscribe(v => { result = v })
    })
    expect(result).toEqual({
      data: null,
      meta: expect.objectContaining({ requestId: 'r' }),
    })
  })

  it('includes pagination meta when provided in envelope options', () => {
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext({
      envelopeOptions: { pagination: { mode: 'offset', page: 1, perPage: 10, total: 42, totalPages: 5, hasMore: true } },
    } as unknown as Partial<Request>)
    const handler: CallHandler = { handle: () => of([1, 2, 3]) }
    let result: unknown
    runWithContext(makeStore(), () => {
      interceptor.intercept(ctx, handler).subscribe(v => { result = v })
    })
    expect((result as { meta: { pagination?: unknown } }).meta.pagination).toMatchObject({
      mode: 'offset',
      page: 1,
      total: 42,
    })
  })

  it('calls setRateLimitHeaders on the response when unauthenticated', () => {
    const setHeader = vi.fn()
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext({}, { setHeader } as Partial<Response> & Record<string, unknown>)
    const handler: CallHandler = { handle: () => of({ ok: true }) }
    runWithContext(
      makeStore({ auth: null }),
      () => { interceptor.intercept(ctx, handler).subscribe() },
    )
    expect(setHeader).toHaveBeenCalledWith('RateLimit-Limit', '60')
    expect(setHeader).toHaveBeenCalledWith('RateLimit-Policy', '60;w=1m')
  })

  it('sets elevated rate limits when authenticated', () => {
    const setHeader = vi.fn()
    const interceptor = new EnvelopeInterceptor()
    const ctx = makeContext({}, { setHeader } as Partial<Response> & Record<string, unknown>)
    const handler: CallHandler = { handle: () => of({ ok: true }) }
    runWithContext(
      makeStore({ auth: { scope: 'customer', userId: 'u-1', sessionId: 's-1', roles: [] } }),
      () => { interceptor.intercept(ctx, handler).subscribe() },
    )
    expect(setHeader).toHaveBeenCalledWith('RateLimit-Limit', '600')
    expect(setHeader).toHaveBeenCalledWith('RateLimit-Policy', '600;w=1m')
  })
})
