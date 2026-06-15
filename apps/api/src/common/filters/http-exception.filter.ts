import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { DomainError, isDomainError, HTTP_STATUS, type ErrorCode } from '@ecom/errors'
import { getErrorMetadata } from '../errors/error-codes'
import { getRequestContext } from '../api/request-context'
import type { ApiErrorEnvelope, ApiFieldError, ApiMeta } from '../api/envelope'

interface NormalizedError {
  status: number
  body: ApiErrorEnvelope
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const response = http.getResponse<Response>()
    const request = http.getRequest<Request>()

    const normalized = this.normalize(exception, request)
    this.logIfNeeded(normalized, exception, request)
    response.status(normalized.status).json(normalized.body)
  }

  private normalize(exception: unknown, request: Request): NormalizedError {
    const ctx = getRequestContext()
    const baseMeta: ApiMeta = {
      requestId: ctx?.requestId ?? 'unknown',
      timestamp: new Date().toISOString(),
      apiVersion: '1',
      ...(ctx?.traceparent ? { traceId: ctx.traceparent } : {}),
    }

    if (isDomainError(exception)) {
      return this.fromDomainError(exception, request, baseMeta)
    }

    if (exception instanceof ZodError) {
      const fields: ApiFieldError[] = exception.issues.map(issue => ({
        path: issue.path.join('.'),
        code: issue.code,
        message: issue.message,
      }))
      return {
        status: HTTP_STATUS.VALIDATION_FAILED,
        body: {
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Validation failed',
            status: HTTP_STATUS.VALIDATION_FAILED,
            safe: true,
            requestId: baseMeta.requestId,
            ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
            path: request.url,
            timestamp: baseMeta.timestamp,
            errors: fields,
          },
          meta: baseMeta,
        },
      }
    }

    if ((Prisma as Record<string, unknown>)['PrismaClientKnownRequestError'] && exception instanceof (Prisma as unknown as { PrismaClientKnownRequestError: new (...args: never[]) => unknown }).PrismaClientKnownRequestError) {
      return this.fromPrismaError(exception as { code: string; meta?: Record<string, unknown>; clientVersion: string }, request, baseMeta)
    }

    if ((Prisma as Record<string, unknown>)['PrismaClientValidationError'] && exception instanceof (Prisma as unknown as { PrismaClientValidationError: new (...args: never[]) => unknown }).PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: {
          error: {
            code: 'DB_VALIDATION_ERROR',
            message: 'Database validation failed',
            status: HttpStatus.BAD_REQUEST,
            safe: false,
            requestId: baseMeta.requestId,
            ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
            path: request.url,
            timestamp: baseMeta.timestamp,
          },
          meta: baseMeta,
        },
      }
    }

    if (exception instanceof HttpException) {
      return this.fromHttpException(exception, request, baseMeta)
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        error: {
          code: 'INTERNAL',
          message: 'An unexpected error occurred',
          status: 500,
          safe: false,
          requestId: baseMeta.requestId,
          ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
          path: request.url,
          timestamp: baseMeta.timestamp,
        },
        meta: baseMeta,
      },
    }
  }

  private fromDomainError(
    err: DomainError,
    request: Request,
    baseMeta: ApiMeta,
  ): NormalizedError {
    const meta = getErrorMetadata(err.code)
    const fields = this.extractFieldErrors(err.context)
    const isSafe = err.safe
    const showMessage = isSafe ? err.message : this.safeMessageFor(err.code)
    const context = isSafe ? err.context : undefined

    const body: ApiErrorEnvelope = {
      error: {
        code: err.code,
        message: showMessage,
        status: err.status,
        safe: isSafe,
        requestId: baseMeta.requestId,
        ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
        path: request.url,
        timestamp: baseMeta.timestamp,
        ...(fields.length > 0 ? { errors: fields } : {}),
        ...(context && Object.keys(context).length > 0 ? { context } : {}),
        ...(meta?.docsSlug ? { docs: `/docs/errors#${meta.docsSlug}` } : {}),
      },
      meta: baseMeta,
    }
    return { status: err.status, body }
  }

  private fromHttpException(
    exception: HttpException,
    request: Request,
    baseMeta: ApiMeta,
  ): NormalizedError {
    const status = exception.getStatus()
    const res = exception.getResponse()
    const message = typeof res === 'string' ? res : ((res as { message?: unknown }).message ?? exception.message)
    const code =
      typeof res === 'object' && res !== null && 'code' in res
        ? String((res as { code: unknown }).code)
        : this.defaultCode(status)
    const fields = this.extractFieldErrorsFromHttpException(res)

    return {
      status,
      body: {
        error: {
          code,
          message: typeof message === 'string' ? message : exception.message,
          status,
          safe: status < 500,
          requestId: baseMeta.requestId,
          ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
          path: request.url,
          timestamp: baseMeta.timestamp,
          ...(fields.length > 0 ? { errors: fields } : {}),
        },
        meta: baseMeta,
      },
    }
  }

  private fromPrismaError(
    err: { code: string; meta?: Record<string, unknown>; clientVersion: string },
    request: Request,
    baseMeta: ApiMeta,
  ): NormalizedError {
    const code = this.prismaErrorToCode(err.code)
    const status = HTTP_STATUS[code] ?? HttpStatus.BAD_REQUEST
    const message = this.prismaErrorToMessage(err.code)
    return {
      status,
      body: {
        error: {
          code,
          message,
          status,
          safe: false,
          requestId: baseMeta.requestId,
          ...(baseMeta.traceId ? { traceId: baseMeta.traceId } : {}),
          path: request.url,
          timestamp: baseMeta.timestamp,
          context: { prismaCode: err.code, ...(err.meta ? { meta: this.safeMeta(err.meta) } : {}) },
        },
        meta: baseMeta,
      },
    }
  }

  private extractFieldErrors(context: Record<string, unknown> | undefined): ApiFieldError[] {
    if (!context) return []
    const errors = context['errors']
    if (!Array.isArray(errors)) return []
    return errors.flatMap(e => {
      if (typeof e !== 'object' || e === null) return []
      const obj = e as Record<string, unknown>
      const path = typeof obj['path'] === 'string' ? obj['path'] : ''
      const code = typeof obj['code'] === 'string' ? obj['code'] : 'invalid'
      const message = typeof obj['message'] === 'string' ? obj['message'] : 'Invalid'
      const fieldError: ApiFieldError = {
        path,
        code,
        message,
        ...('expected' in obj ? { expected: String(obj['expected']) } : {}),
        ...('received' in obj ? { received: String(obj['received']) } : {}),
      }
      return [fieldError]
    })
  }

  private extractFieldErrorsFromHttpException(res: string | object): ApiFieldError[] {
    if (typeof res === 'string') return []
    const obj = res as Record<string, unknown>
    if (!Array.isArray(obj['message'])) return []
    return (obj['message'] as Array<unknown>).flatMap(m => {
      if (typeof m !== 'object' || m === null) return []
      const x = m as Record<string, unknown>
      return [{ path: String(x['property'] ?? ''), code: String(x['code'] ?? 'invalid'), message: String(x['message'] ?? 'Invalid') }]
    })
  }

  private safeMeta(meta: unknown): unknown {
    if (typeof meta !== 'object' || meta === null) return meta
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(meta as Record<string, unknown>)) {
      if (k === 'password' || k === 'token' || k === 'secret' || k === 'authorization') continue
      out[k] = v
    }
    return out
  }

  private prismaErrorToCode(prismaCode: string): ErrorCode {
    switch (prismaCode) {
      case 'P2002':
        return 'CONFLICT'
      case 'P2025':
        return 'NOT_FOUND'
      case 'P2003':
        return 'CONFLICT'
      case 'P2000':
      case 'P2001':
      case 'P2004':
      case 'P2005':
      case 'P2006':
      case 'P2007':
      case 'P2008':
      case 'P2009':
      case 'P2010':
      case 'P2011':
      case 'P2012':
      case 'P2013':
      case 'P2014':
      case 'P2015':
      case 'P2016':
      case 'P2017':
      case 'P2018':
      case 'P2019':
      case 'P2020':
      case 'P2021':
      case 'P2022':
      case 'P2023':
      case 'P2024':
      case 'P2026':
      case 'P2027':
        return 'DATABASE_ERROR'
      default:
        return 'INTERNAL'
    }
  }

  private prismaErrorToMessage(prismaCode: string): string {
    const map: Record<string, string> = {
      P2002: 'A record with these values already exists',
      P2025: 'Resource not found',
      P2003: 'Related resource constraint failed',
    }
    return map[prismaCode] ?? 'A database error occurred'
  }

  private defaultCode(status: number): string {
    const map: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      410: 'GONE',
      413: 'PAYLOAD_TOO_LARGE',
      415: 'UNSUPPORTED_MEDIA_TYPE',
      422: 'INVARIANT_VIOLATION',
      429: 'RATE_LIMITED',
      500: 'INTERNAL',
      502: 'EXTERNAL_API_ERROR',
      503: 'DATABASE_ERROR',
      504: 'TIMEOUT',
    }
    return map[status] ?? 'ERROR'
  }

  private safeMessageFor(code: ErrorCode): string {
    const map: Record<ErrorCode, string> = {
      VALIDATION_FAILED: 'Validation failed',
      UNAUTHORIZED: 'Authentication required',
      FORBIDDEN: 'You do not have permission to perform this action',
      NOT_FOUND: 'Resource not found',
      CONFLICT: 'Conflict with current state',
      RATE_LIMITED: 'Too many requests',
      IDEMPOTENCY_CONFLICT: 'Idempotency key was used with a different payload',
      INVARIANT_VIOLATION: 'Operation violates a domain rule',
      CURRENCY_MISMATCH: 'Currency mismatch',
      INVALID_MONEY: 'Invalid amount',
      INVALID_ID: 'Invalid identifier',
      OUT_OF_STOCK: 'One or more items are out of stock',
      PRICE_CHANGED: 'A price changed since you last viewed it',
      PAYMENT_DECLINED: 'Payment was declined',
      PAYMENT_FAILED: 'Payment failed',
      PAYMENT_PROVIDER_ERROR: 'Payment provider is unavailable',
      SHIPPING_UNAVAILABLE: 'Shipping is not available for this address',
      TAX_CALCULATION_FAILED: 'Tax could not be calculated',
      SEARCH_INDEX_UNAVAILABLE: 'Search is temporarily unavailable',
      STORAGE_UPLOAD_FAILED: 'Upload failed',
      EMAIL_DELIVERY_FAILED: 'Email delivery failed',
      WEBHOOK_SIGNATURE_INVALID: 'Invalid webhook signature',
      WEBHOOK_DELIVERY_FAILED: 'Webhook delivery failed',
      EXTERNAL_API_ERROR: 'External service is unavailable',
      DATABASE_ERROR: 'Service is temporarily unavailable',
      CACHE_ERROR: 'Service is temporarily unavailable',
      TIMEOUT: 'The request timed out',
      INTERNAL: 'An unexpected error occurred',
    }
    return map[code] ?? 'An unexpected error occurred'
  }

  private logIfNeeded(normalized: NormalizedError, exception: unknown, request: Request): void {
    if (normalized.status >= 500) {
      this.logger.error(
        `[${request.method} ${request.url}] ${normalized.status} ${normalized.body.error.code}: ${
          exception instanceof Error ? exception.message : String(exception)
        }`,
        exception instanceof Error ? exception.stack : undefined,
      )
    } else if (normalized.status >= 400) {
      this.logger.warn(
        `[${request.method} ${request.url}] ${normalized.status} ${normalized.body.error.code}`,
      )
    }
  }
}
