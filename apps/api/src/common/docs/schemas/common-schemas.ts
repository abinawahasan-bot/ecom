import { z } from 'zod'

export const OffsetPaginationResponseSchema = z.object({
  mode: z.literal('offset'),
  page: z.number().int().min(1),
  perPage: z.number().int().min(1).max(100),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasMore: z.boolean(),
})

export const CursorPaginationResponseSchema = z.object({
  mode: z.literal('cursor'),
  perPage: z.number().int().min(1).max(100),
  nextCursor: z.string().nullable(),
  prevCursor: z.string().nullable(),
  hasMore: z.boolean(),
  total: z.number().int().min(0).optional(),
})

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    status: z.number().int(),
    safe: z.boolean(),
    requestId: z.string().optional(),
    traceId: z.string().optional(),
    path: z.string().optional(),
    timestamp: z.string().datetime({ offset: true }),
    errors: z.array(z.object({
      path: z.string(),
      code: z.string(),
      message: z.string(),
      expected: z.string().optional(),
      received: z.unknown().optional(),
      keys: z.array(z.string()).optional(),
    })).optional(),
    context: z.record(z.string(), z.unknown()).optional(),
    docs: z.string().optional(),
  }),
  meta: z.object({
    requestId: z.string(),
    timestamp: z.string().datetime({ offset: true }),
    apiVersion: z.string(),
    traceId: z.string().optional(),
  }),
})

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>
export type OffsetPagination = z.infer<typeof OffsetPaginationResponseSchema>
export type CursorPagination = z.infer<typeof CursorPaginationResponseSchema>
