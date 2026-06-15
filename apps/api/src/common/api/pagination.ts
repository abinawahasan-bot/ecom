import { z } from 'zod'
import type { ApiPagination } from './envelope'

export const CURSOR_PREFIX = 'cursor:'

export const CursorCodec = {
  encode(value: string | number | Date): string {
    const str = value instanceof Date ? value.toISOString() : String(value)
    return Buffer.from(str, 'utf-8').toString('base64url')
  },
  decode(cursor: string): string {
    try {
      return Buffer.from(cursor, 'base64url').toString('utf-8')
    } catch {
      return ''
    }
  },
}

export interface OffsetPaginationInput {
  page: number
  perPage: number
  offset: number
  limit: number
}

export interface CursorPaginationInput {
  cursor?: string | null
  limit: number
  decodedCursor: string | null
}

export interface OffsetPaginationResult {
  page: number
  perPage: number
  total: number
  totalPages: number
  hasMore: boolean
  offset: number
  limit: number
}

export interface CursorPaginationResult<T> {
  items: T[]
  nextCursor: string | null
  prevCursor: string | null
  hasMore: boolean
  total: number | null
}

export const OffsetPaginationInputSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
})

export const CursorPaginationInputSchema = z.object({
  cursor: z.string().min(1).max(512).optional().nullable(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export type OffsetPaginationInputParsed = z.infer<typeof OffsetPaginationInputSchema>
export type CursorPaginationInputParsed = z.infer<typeof CursorPaginationInputSchema>

export function parseOffset(input: OffsetPaginationInputParsed): OffsetPaginationInput {
  const { page, perPage } = input
  return {
    page,
    perPage,
    offset: (page - 1) * perPage,
    limit: perPage,
  }
}

export function parseCursor(input: CursorPaginationInputParsed): CursorPaginationInput {
  const decodedCursor = input.cursor ? CursorCodec.decode(input.cursor) : null
  return {
    cursor: input.cursor ?? null,
    limit: input.limit,
    decodedCursor,
  }
}

export function buildOffsetMeta(
  input: OffsetPaginationInputParsed,
  total: number,
): ApiPagination {
  const totalPages = Math.max(1, Math.ceil(total / input.perPage))
  return {
    mode: 'offset',
    page: input.page,
    perPage: input.perPage,
    total,
    totalPages,
    hasMore: input.page < totalPages,
  }
}

export function buildCursorMeta<T>(
  items: T[],
  limit: number,
  cursorOf: (item: T) => string | number | Date,
  options: { includeTotal?: () => Promise<number> | number } = {},
): ApiPagination {
  const hasMore = items.length > limit
  const visible = hasMore ? items.slice(0, limit) : items
  const last = visible.length > 0 ? visible[visible.length - 1] : null
  const first = visible.length > 0 ? visible[0] : null
  return {
    mode: 'cursor',
    perPage: limit,
    nextCursor: hasMore && last ? CursorCodec.encode(cursorOf(last)) : null,
    prevCursor: first ? CursorCodec.encode(cursorOf(first)) : null,
    hasMore,
  }
}

export async function buildCursorMetaAsync<T>(
  items: T[],
  limit: number,
  cursorOf: (item: T) => string | number | Date,
  totalPromise?: Promise<number> | number,
): Promise<{ items: T[]; meta: ApiPagination }> {
  const hasMore = items.length > limit
  const visible = hasMore ? items.slice(0, limit) : items
  const last = visible.length > 0 ? visible[visible.length - 1] : null
  const first = visible.length > 0 ? visible[0] : null
  const total = totalPromise !== undefined ? await totalPromise : null
  const meta: ApiPagination = {
    mode: 'cursor',
    perPage: limit,
    nextCursor: hasMore && last ? CursorCodec.encode(cursorOf(last)) : null,
    prevCursor: first ? CursorCodec.encode(cursorOf(first)) : null,
    hasMore,
    ...(total !== null ? { total } : {}),
  }
  return { items: visible, meta }
}
