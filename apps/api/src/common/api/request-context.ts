import { AsyncLocalStorage } from 'node:async_hooks'
import type { Request } from 'express'

export type AuthContext =
  | {
      readonly scope: 'customer'
      readonly userId: string
      readonly sessionId: string
      readonly roles: readonly string[]
    }
  | {
      readonly scope: 'admin'
      readonly userId: string
      readonly sessionId: string
      readonly roles: readonly string[]
    }
  | {
      readonly scope: 'service'
      readonly serviceName: string
    }
  | null

export interface RequestContextStore {
  readonly requestId: string
  readonly correlationId: string
  readonly traceparent: string
  readonly spanId: string
  readonly tracestate?: string
  readonly method: string
  readonly path: string
  readonly ip: string
  readonly userAgent: string | null
  readonly startedAt: number
  readonly auth: AuthContext
}

export const requestContextStorage = new AsyncLocalStorage<RequestContextStore>()

export function runWithContext<T>(ctx: RequestContextStore, fn: () => T): T {
  return requestContextStorage.run(ctx, fn)
}

export function getRequestContext(): RequestContextStore | undefined {
  return requestContextStorage.getStore()
}

export function getRequestContextOrThrow(): RequestContextStore {
  const ctx = requestContextStorage.getStore()
  if (!ctx) throw new Error('No request context available')
  return ctx
}

export function getRequestId(): string | undefined {
  return requestContextStorage.getStore()?.requestId
}

export function setAuthContext(auth: AuthContext): void {
  const ctx = requestContextStorage.getStore()
  if (!ctx) return
  Object.assign(ctx, { auth })
}

export function contextFromRequest(req: Request): Partial<RequestContextStore> {
  const raw = (req as Request & { requestId?: string; correlationId?: string })
  return {
    requestId: raw.requestId ?? '',
    correlationId: raw.correlationId ?? '',
  }
}
