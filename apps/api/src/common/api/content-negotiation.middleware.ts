import { Injectable, NestMiddleware } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'
import { getRequestContext } from './request-context'

const ACCEPT_LANGUAGE_HEADER = 'accept-language'
const DEFAULT_API_VERSION = '1'

@Injectable()
export class ContentNegotiationMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    res.setHeader('Vary', 'Accept, Accept-Encoding, Accept-Language, Origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-API-Version', this.detectApiVersion(req))

    const accept = req.headers.accept
    if (typeof accept === 'string' && accept.length > 0) {
      if (!this.acceptsJson(accept)) {
        res.status(406).json({
          error: {
            code: 'NOT_ACCEPTABLE',
            message: 'This API only serves application/json. Update the Accept header.',
            status: 406,
            safe: true,
            timestamp: new Date().toISOString(),
          },
          meta: this.metaFromContext(),
        })
        return
      }
    } else {
      req.headers.accept = 'application/json'
    }

    next()
  }

  private acceptsJson(accept: string): boolean {
    if (accept.includes('*/*') || accept.includes('application/*')) return true
    return accept.split(',').some(part => {
      const [mediaType, ...params] = part.trim().split(';')
      if (mediaType !== 'application/json') return false
      return params.every(p => {
        const [k, v] = p.trim().split('=')
        if (k !== 'q') return true
        return Number(v) > 0
      })
    })
  }

  private detectApiVersion(req: Request): string {
    const header = req.headers['x-api-version']
    if (typeof header === 'string' && /^[1-9][0-9]*$/.test(header)) return header
    const path = req.originalUrl ?? req.url ?? ''
    const match = path.match(/^\/?v(\d+)(?:\/|$)/)
    return match ? match[1]! : DEFAULT_API_VERSION
  }

  private metaFromContext(): { requestId: string; timestamp: string; apiVersion: string } {
    const ctx = getRequestContext()
    return {
      requestId: ctx?.requestId ?? 'unknown',
      timestamp: new Date().toISOString(),
      apiVersion: ctx?.traceparent ? '1' : '1',
    }
  }
}

export const _ = ACCEPT_LANGUAGE_HEADER
