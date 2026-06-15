import type { Response } from 'express'
import type { RequestContextStore } from './request-context'

const RATE_LIMIT_BUCKETS = ['1s', '10s', '1m', '15m', '1h', '1d'] as const
type RateLimitWindow = (typeof RATE_LIMIT_BUCKETS)[number]

export function setRateLimitHeaders(res: Response, ctx: RequestContextStore | undefined): void {
  if (!ctx) return
  const limits = ctx.auth
    ? { limit: 600, remaining: 599, reset: 60, window: '1m' as RateLimitWindow }
    : { limit: 60, remaining: 59, reset: 60, window: '1m' as RateLimitWindow }
  res.setHeader('RateLimit-Limit', String(limits.limit))
  res.setHeader('RateLimit-Remaining', String(Math.max(0, limits.remaining)))
  res.setHeader('RateLimit-Reset', String(limits.reset))
  res.setHeader('RateLimit-Policy', `${limits.limit};w=${limits.window}`)
}
