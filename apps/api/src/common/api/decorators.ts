import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import type { RequestContextStore } from './request-context'
import { getRequestContextOrThrow } from './request-context'

export const PAGINATION_OPTIONS = 'api:pagination:options'

export interface PaginationOptions {
  mode: 'offset' | 'cursor'
  maxLimit?: number
  defaultLimit?: number
}

export const ApiPaginationMode = (options: PaginationOptions): MethodDecorator => {
  return (target, propertyKey, descriptor) => {
    if (descriptor && propertyKey !== undefined) {
      SetMetadata(`${PAGINATION_OPTIONS}:${String(propertyKey)}`, options)(target, propertyKey, descriptor)
    }
  }
}

export const CurrentContext = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestContextStore => {
    return getRequestContextOrThrow()
  },
)

export const ClientIp = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<Request>()
    const xff = req.headers['x-forwarded-for']
    if (typeof xff === 'string' && xff.length > 0) {
      const first = xff.split(',')[0]!.trim()
      if (first.length > 0) return first
    }
    return req.ip ?? req.socket.remoteAddress ?? 'unknown'
  },
)
