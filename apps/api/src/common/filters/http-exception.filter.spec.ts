import { describe, it, expect, vi, beforeAll } from 'vitest'
import { ArgumentsHost, HttpException, HttpStatus, BadRequestException, NotFoundException } from '@nestjs/common'
import { ZodError, z } from 'zod'
import {
  DomainError,
  NotFoundError,
  UnauthorizedError,
  OutOfStockError,
  RateLimitedError,
  ValidationError,
} from '@ecom/errors'
import { GlobalExceptionFilter } from './http-exception.filter'
import { runWithContext } from '../api/request-context'
import type { Request, Response } from 'express'

vi.mock('@prisma/client', () => {
  class PrismaClientKnownRequestError extends Error {
    public readonly code: string
    public readonly meta: Record<string, unknown> | undefined
    public readonly clientVersion: string
    public constructor(
      message: string,
      options: { code: string; clientVersion: string; meta?: Record<string, unknown> },
    ) {
      super(message)
      this.name = 'PrismaClientKnownRequestError'
      this.code = options.code
      this.clientVersion = options.clientVersion
      this.meta = options.meta
    }
  }
  class PrismaClientValidationError extends Error {
    public readonly clientVersion: string
    public constructor(message: string, options: { clientVersion: string }) {
      super(message)
      this.name = 'PrismaClientValidationError'
      this.clientVersion = options.clientVersion
    }
  }
  return {
    Prisma: {
      PrismaClientKnownRequestError,
      PrismaClientValidationError,
    },
  }
})

let PrismaClientKnownRequestError: new (...args: ConstructorParameters<typeof Error>) => Error & { code: string; meta?: Record<string, unknown>; clientVersion: string }
let PrismaClientValidationError: new (...args: ConstructorParameters<typeof Error>) => Error & { clientVersion: string }

beforeAll(async () => {
  const mod = await import('@prisma/client')
  PrismaClientKnownRequestError = (mod.Prisma as unknown as { PrismaClientKnownRequestError: typeof PrismaClientKnownRequestError }).PrismaClientKnownRequestError
  PrismaClientValidationError = (mod.Prisma as unknown as { PrismaClientValidationError: typeof PrismaClientValidationError }).PrismaClientValidationError
})

const makeHost = (req: Partial<Request> = {}, res: Partial<Response> = {}): { host: ArgumentsHost; res: Response & { _body?: unknown; _status?: number; _headers: Record<string, unknown> } } => {
  let status = 200
  const headers: Record<string, unknown> = {}
  const capture: Response & { _body?: unknown; _status?: number; _headers: Record<string, unknown> } = {
    _headers: headers,
    setHeader: (k: string, v: unknown) => { headers[k.toLowerCase()] = v; return capture },
    getHeader: (k: string) => headers[k.toLowerCase()],
    status: (code: number) => { status = code; return capture },
    json: (body: unknown) => { capture._body = body; return capture },
  } as Response & { _body?: unknown; _status?: number; _headers: Record<string, unknown> }
  Object.defineProperty(capture, 'statusCode', { get: () => status, configurable: true })
  const host: ArgumentsHost = {
    switchToHttp: () => ({
      getRequest: <T = Request>() => req as T,
      getResponse: <T = Response>() => capture as T,
      getNext: <T = () => void>() => (() => undefined) as T,
    }),
  } as unknown as ArgumentsHost
  return { host, res: capture }
}

const run = (exception: unknown, req: Partial<Request> = {}, status = 200) => {
  const { host, res } = makeHost({ method: 'GET', url: '/v1/test', ...req }, {})
  const filter = new GlobalExceptionFilter()
  filter.catch(exception, host)
  return res._body as {
    error: {
      code: string
      message: string
      status: number
      safe: boolean
      requestId: string
      path?: string
      timestamp?: string
      errors?: Array<{ path: string; code: string; message: string }>
      context?: Record<string, unknown>
      docs?: string
    }
    meta: { requestId: string; timestamp: string; apiVersion: string }
  }
}

describe('GlobalExceptionFilter', () => {
  it('maps a DomainError to its registered status and code', () => {
    const body = run(new NotFoundError('Order 42 missing'))
    expect(body.error.code).toBe('NOT_FOUND')
    expect(body.error.status).toBe(404)
    expect(body.error.message).toBe('Order 42 missing')
    expect(body.error.safe).toBe(true)
  })

  it('strips context for unsafe errors and replaces the message', () => {
    class SecretError extends DomainError {
      constructor() {
        super('INTERNAL', 'database connection refused at 10.0.0.5', { safe: false, context: { host: '10.0.0.5' } })
      }
    }
    const body = run(new SecretError())
    expect(body.error.code).toBe('INTERNAL')
    expect(body.error.status).toBe(500)
    expect(body.error.safe).toBe(false)
    expect(body.error.message).toBe('An unexpected error occurred')
    expect(body.error.context).toBeUndefined()
  })

  it('maps ZodError to a VALIDATION_FAILED envelope with field errors', () => {
    const result = z.object({ email: z.string().email(), age: z.number().int().min(0) }).safeParse({ email: 'no', age: -1 })
    expect(result.success).toBe(false)
    const body = run(result.error as ZodError)
    expect(body.error.code).toBe('VALIDATION_FAILED')
    expect(body.error.status).toBe(400)
    expect(body.error.errors).toHaveLength(2)
    expect(body.error.errors?.map(e => e.path)).toEqual(['email', 'age'])
  })

  it('maps PrismaClientKnownRequestError P2002 to CONFLICT', () => {
    const err = new PrismaClientKnownRequestError('unique violation', { code: 'P2002', clientVersion: '5.x', meta: { target: ['email'] } } as never)
    const body = run(err)
    expect(body.error.code).toBe('CONFLICT')
    expect(body.error.status).toBe(409)
    expect(body.error.context).toMatchObject({ prismaCode: 'P2002' })
  })

  it('maps Prisma P2025 to NOT_FOUND', () => {
    const err = new PrismaClientKnownRequestError('not found', { code: 'P2025', clientVersion: '5.x' } as never)
    const body = run(err)
    expect(body.error.code).toBe('NOT_FOUND')
  })

  it('redacts sensitive fields from Prisma meta', () => {
    const err = new PrismaClientKnownRequestError('x', { code: 'P2002', clientVersion: '5.x', meta: { password: 'secret', token: 'abc', target: ['email'] } } as never)
    const body = run(err)
    expect(body.error.context).toMatchObject({ prismaCode: 'P2002', meta: { target: ['email'] } })
    expect(JSON.stringify(body.error.context)).not.toContain('secret')
    expect(JSON.stringify(body.error.context)).not.toContain('abc')
  })

  it('maps PrismaClientValidationError to DB_VALIDATION_ERROR', () => {
    const err = new PrismaClientValidationError('bad query', { clientVersion: '5.x' } as never)
    const body = run(err)
    expect(body.error.code).toBe('DB_VALIDATION_ERROR')
    expect(body.error.status).toBe(400)
    expect(body.error.safe).toBe(false)
  })

  it('maps HttpException to its status with a default code', () => {
    const body = run(new BadRequestException('bad'))
    expect(body.error.status).toBe(400)
    expect(body.error.code).toBe('BAD_REQUEST')
  })

  it('maps HttpException with explicit code in response', () => {
    const body = run(new HttpException({ code: 'CUSTOM', message: 'nope' }, 422))
    expect(body.error.status).toBe(422)
    expect(body.error.code).toBe('CUSTOM')
  })

  it('extracts field errors from Nest validation pipe shape', () => {
    const body = run(
      new BadRequestException({
        message: [
          { property: 'email', code: 'invalid_string', message: 'must be an email' },
          { property: 'password', code: 'too_small', message: 'must be at least 12' },
        ],
      }),
    )
    expect(body.error.errors).toHaveLength(2)
    expect(body.error.errors?.[0]?.path).toBe('email')
  })

  it('falls back to 500 for unknown exceptions', () => {
    const body = run(new Error('kaboom'))
    expect(body.error.code).toBe('INTERNAL')
    expect(body.error.status).toBe(500)
    expect(body.error.safe).toBe(false)
  })

  it('handles non-Error throws', () => {
    const body = run('a string was thrown')
    expect(body.error.code).toBe('INTERNAL')
    expect(body.error.status).toBe(500)
  })

  it('attaches requestId and path', () => {
    const body = run(new UnauthorizedError(), { method: 'GET', url: '/v1/admin/users' })
    expect(body.error.requestId).toBe('unknown')
    expect(body.error.path).toBe('/v1/admin/users')
  })

  it('enriches response with context requestId when AsyncLocalStorage is set', () => {
    let captured: unknown = null
    const filter = new GlobalExceptionFilter()
    const { host } = makeHost({ method: 'GET', url: '/v1/test' }, {})
    const handler = () => {
      filter.catch(new NotFoundError('not here'), host)
      captured = host.switchToHttp().getResponse<{ _body?: unknown }>()._body
    }
    runWithContext({ requestId: 'req-abc' } as never, handler)
    expect((captured as { error: { requestId: string } }).error.requestId).toBe('req-abc')
  })

  it('maps OutOfStockError to 409 with structured context', () => {
    const body = run(new OutOfStockError('var-1', 5, 2))
    expect(body.error.code).toBe('OUT_OF_STOCK')
    expect(body.error.status).toBe(409)
    expect(body.error.context).toMatchObject({ variantId: 'var-1', requested: 5, available: 2 })
  })

  it('maps RateLimitedError to 429 and includes retryAfterSeconds in context', () => {
    const body = run(new RateLimitedError('Slow down', 30))
    expect(body.error.code).toBe('RATE_LIMITED')
    expect(body.error.status).toBe(429)
    expect(body.error.context).toMatchObject({ retryAfterSeconds: 30 })
  })

  it('maps ValidationError with field-level context to structured errors', () => {
    const body = run(
      new ValidationError('Invalid', {
        errors: [
          { path: 'email', code: 'invalid_string', message: 'must be an email' },
        ],
      }),
    )
    expect(body.error.code).toBe('VALIDATION_FAILED')
    expect(body.error.errors?.[0]?.path).toBe('email')
  })

  it('attaches docs link when DomainError has a registered slug', () => {
    const body = run(new NotFoundError('not here'))
    expect(body.error.code).toBe('NOT_FOUND')
    expect(body.error.docs).toBe('/docs/errors#not-found')
  })

  it('maps unknown status code to ERROR', () => {
    const body = run(new HttpException('weird', 418))
    expect(body.error.status).toBe(418)
    expect(body.error.code).toBe('ERROR')
  })

  it('maps status 502 to EXTERNAL_API_ERROR default', () => {
    const body = run(new HttpException('bad gateway', HttpStatus.BAD_GATEWAY))
    expect(body.error.status).toBe(502)
    expect(body.error.code).toBe('EXTERNAL_API_ERROR')
  })

  it('maps status 503 to DATABASE_ERROR default', () => {
    const body = run(new HttpException('unavail', HttpStatus.SERVICE_UNAVAILABLE))
    expect(body.error.code).toBe('DATABASE_ERROR')
  })
})
