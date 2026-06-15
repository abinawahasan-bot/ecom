import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createHash } from 'node:crypto'
import { IdempotencyMiddleware, IDEMPOTENCY_KEY_PATTERN } from './idempotency.middleware'
import { runWithContext, type RequestContextStore } from './request-context'
import type { Request, Response } from 'express'

const makeReq = (overrides: Partial<Request> = {}): Request =>
  ({ method: 'POST', headers: {}, body: { foo: 'bar' }, url: '/v1/test', ...overrides } as Request)

interface FakeRes extends Response {
  _body?: unknown
  _status: number
  _headers: Record<string, unknown>
  _emit: (event: string) => void
}

const makeRes = (): FakeRes => {
  const headers: Record<string, unknown> = {}
  const handlers: Record<string, Array<() => void>> = {}
  let status = 200
  const res: FakeRes = {
    _status: status,
    _headers: headers,
    _emit: (event: string) => {
      ;(handlers[event] ?? []).forEach(h => h())
    },
    setHeader: (k: string, v: unknown) => { headers[k.toLowerCase()] = v; return res },
    getHeader: (k: string) => headers[k.toLowerCase()],
    status: (code: number) => { status = code; res._status = code; return res },
    json: (body: unknown) => { res._body = body; return res },
    on: (event: string, handler: () => void) => {
      if (!handlers[event]) handlers[event] = []
      handlers[event].push(handler)
      return res
    },
  } as FakeRes
  Object.defineProperty(res, 'statusCode', { get: () => status, configurable: true })
  return res
}

const makeStore = (overrides: Partial<RequestContextStore> = {}): RequestContextStore => ({
  requestId: 'r',
  correlationId: 'c',
  traceparent: '',
  spanId: '',
  method: 'POST',
  path: '/v1/test',
  ip: '127.0.0.1',
  userAgent: 'test',
  startedAt: Date.now(),
  auth: null,
  ...overrides,
})

describe('IDEMPOTENCY_KEY_PATTERN', () => {
  it.each(['abcd1234', 'a_b-c.d:e', 'A1B2C3D4E5F6G7H8'])('accepts %s', key => {
    expect(IDEMPOTENCY_KEY_PATTERN.test(key)).toBe(true)
  })
  it.each(['short', 'has space', 'has/slash', 'has!bang'])('rejects %s', key => {
    expect(IDEMPOTENCY_KEY_PATTERN.test(key)).toBe(false)
  })
})

describe('IdempotencyMiddleware', () => {
  let next: ReturnType<typeof vi.fn>
  let redis: { get: ReturnType<typeof vi.fn>; setex: ReturnType<typeof vi.fn>; del: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    next = vi.fn()
    redis = { get: vi.fn(), setex: vi.fn().mockResolvedValue('OK'), del: vi.fn().mockResolvedValue(1) }
  })

  it('passes through GET requests', () => {
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ method: 'GET' })
    const res = makeRes()
    middleware.use(req, res, next)
    expect(next).toHaveBeenCalled()
  })

  it('passes through POST without an Idempotency-Key', () => {
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq()
    const res = makeRes()
    middleware.use(req, res, next)
    expect(next).toHaveBeenCalled()
  })

  it('rejects invalid Idempotency-Key with 400', () => {
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'short' } })
    const res = makeRes()
    middleware.use(req, res, next)
    expect(next).not.toHaveBeenCalled()
    expect(res._body).toMatchObject({
      error: expect.objectContaining({ code: 'IDEMPOTENCY_KEY_INVALID', status: 400 }),
    })
  })

  it('passes through if no redis is provided', () => {
    const middleware = new IdempotencyMiddleware(null)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    middleware.use(req, res, next)
    expect(next).toHaveBeenCalled()
  })

  it('returns the stored response on Idempotent-Replay for matching payload', async () => {
    const scope = 'ip:127.0.0.1'
    const method = 'POST'
    const body = '{"foo":"bar"}'
    const requestHash = createHash('sha256').update(scope).update('\n').update(method).update('\n').update(body).digest('hex')
    const record = { statusCode: 200, body: { ok: 1 }, requestHash, createdAt: 1 }
    redis.get.mockResolvedValue(JSON.stringify(record))
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    runWithContext(makeStore({ ip: '127.0.0.1' }), () => middleware.use(req, res, next))
    await new Promise(r => setImmediate(r))
    expect(res._headers['idempotent-replay']).toBe('true')
    expect(res._body).toEqual({ ok: 1 })
  })

  it('returns 409 on payload mismatch', async () => {
    const record = { statusCode: 200, body: { ok: 1 }, requestHash: 'different', createdAt: 1 }
    redis.get.mockResolvedValue(JSON.stringify(record))
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    runWithContext(makeStore({ ip: '127.0.0.1' }), () => middleware.use(req, res, next))
    await new Promise(r => setImmediate(r))
    expect(next).not.toHaveBeenCalled()
    expect(res._body).toMatchObject({ error: { code: 'IDEMPOTENCY_CONFLICT', status: 409 } })
  })

  it('persists the response on finish with 24h TTL', async () => {
    redis.get.mockResolvedValue(null)
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    runWithContext(makeStore({ ip: '127.0.0.1' }), () => middleware.use(req, res, next))
    await new Promise(r => setImmediate(r))
    expect(next).toHaveBeenCalled()
    res.json({ data: { id: '1' }, meta: { requestId: 'r' } })
    res._emit('finish')
    await new Promise(r => setImmediate(r))
    expect(redis.setex).toHaveBeenCalled()
    const [key, ttl] = redis.setex.mock.calls[0] ?? []
    expect(key).toMatch(/^idemp:ip:127\.0\.0\.1:abcdefgh12345678$/)
    expect(ttl).toBe(86_400)
  })

  it('scopes the key by user when authenticated', () => {
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    void runWithContext(
      makeStore({ auth: { scope: 'customer', userId: 'u-1', sessionId: 's-1', roles: [] } }),
      () => middleware.use(req, res, next),
    )
    expect(redis.get).toHaveBeenCalledWith(expect.stringMatching(/^idemp:customer:u-1:/))
  })

  it('scopes the key by IP when unauthenticated', () => {
    const middleware = new IdempotencyMiddleware(redis as never)
    const req = makeReq({ headers: { 'idempotency-key': 'abcdefgh12345678' } })
    const res = makeRes()
    void runWithContext(makeStore({ ip: '5.6.7.8' }), () => middleware.use(req, res, next))
    expect(redis.get).toHaveBeenCalledWith(expect.stringMatching(/^idemp:ip:5\.6\.7\.8:/))
  })
})
