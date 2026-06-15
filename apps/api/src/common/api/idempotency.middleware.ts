import { Injectable, NestMiddleware, Inject, Optional } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'
import { createHash } from 'node:crypto'
import type Redis from 'ioredis'
import { REDIS } from '../../common/redis/redis.tokens'
import { getRequestContext } from './request-context'

export const IDEMPOTENCY_HEADER = 'idempotency-key'
export const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._\-:]{8,255}$/
const TTL_SECONDS = 86_400
const MAX_KEY_LENGTH = 255
const MIN_KEY_LENGTH = 8

export interface IdempotencyRecord {
  statusCode: number
  body: unknown
  requestHash: string
  createdAt: number
}

@Injectable()
export class IdempotencyMiddleware implements NestMiddleware {
  private readonly isWriteMethod: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

  constructor(@Optional() @Inject(REDIS) private readonly redis: Redis | null) {}

  use(req: Request, res: Response, next: NextFunction): void {
    if (!this.isWriteMethod.has(req.method)) {
      next()
      return
    }
    const key = req.headers[IDEMPOTENCY_HEADER]
    if (typeof key !== 'string' || key.length === 0) {
      next()
      return
    }
    if (key.length < MIN_KEY_LENGTH || key.length > MAX_KEY_LENGTH || !IDEMPOTENCY_KEY_PATTERN.test(key)) {
      res.status(400).json({
        error: {
          code: 'IDEMPOTENCY_KEY_INVALID',
          message: 'Idempotency-Key must be 8-255 characters of [A-Za-z0-9._:-].',
          status: 400,
          safe: true,
          requestId: getRequestContext()?.requestId,
          timestamp: new Date().toISOString(),
        },
        meta: { requestId: getRequestContext()?.requestId ?? 'unknown', timestamp: new Date().toISOString(), apiVersion: '1' },
      })
      return
    }
    if (!this.redis) {
      next()
      return
    }
    void this.process(req, res, key, next)
  }

  private async process(req: Request, res: Response, key: string, next: NextFunction): Promise<void> {
    const scope = this.buildScope(req)
    const redisKey = `idemp:${scope}:${key}`
    const requestHash = this.hash(scope, req.method, this.stringifyBody(req.body))

    const existing = await this.redis!.get(redisKey)
    if (existing) {
      let record: IdempotencyRecord
      try {
        record = JSON.parse(existing) as IdempotencyRecord
      } catch {
        await this.redis!.del(redisKey)
        next()
        this.installCapture(req, res, redisKey, requestHash)
        return
      }
      if (record.requestHash !== requestHash) {
        res.status(409).json({
          error: {
            code: 'IDEMPOTENCY_CONFLICT',
            message: 'Idempotency key was used with a different request payload.',
            status: 409,
            safe: true,
            requestId: getRequestContext()?.requestId,
            timestamp: new Date().toISOString(),
          },
          meta: { requestId: getRequestContext()?.requestId ?? 'unknown', timestamp: new Date().toISOString(), apiVersion: '1' },
        })
        return
      }
      res.setHeader('Idempotent-Replay', 'true')
      res.status(record.statusCode).json(record.body)
      return
    }

    next()
    this.installCapture(req, res, redisKey, requestHash)
  }

  private installCapture(req: Request, res: Response, redisKey: string, requestHash: string): void {
    const originalJson = res.json.bind(res)
    let captured: unknown = null
    res.json = (body: unknown) => {
      captured = body
      return originalJson(body)
    }
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 500) {
        const record: IdempotencyRecord = {
          statusCode: res.statusCode,
          body: captured,
          requestHash,
          createdAt: Date.now(),
        }
        this.redis!.setex(redisKey, TTL_SECONDS, JSON.stringify(record)).catch(() => {
          // best-effort persistence; do not fail the request
        })
      }
    })
    void req
  }

  private buildScope(req: Request): string {
    const ctx = getRequestContext()
    if (ctx?.auth) {
      if (ctx.auth.scope === 'service') {
        return `service:${ctx.auth.serviceName}`
      }
      return `${ctx.auth.scope}:${ctx.auth.userId}`
    }
    return `ip:${ctx?.ip ?? 'unknown'}`
  }

  private stringifyBody(body: unknown): string {
    if (body === undefined || body === null) return ''
    return JSON.stringify(body)
  }

  private hash(scope: string, method: string, body: string): string {
    return createHash('sha256').update(scope).update('\n').update(method).update('\n').update(body).digest('hex')
  }
}
