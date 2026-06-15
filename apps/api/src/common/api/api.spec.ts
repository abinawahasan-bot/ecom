import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import {
  OffsetPaginationInputSchema,
  CursorPaginationInputSchema,
  CursorCodec,
  parseOffset,
  buildOffsetMeta,
  buildCursorMetaAsync,
} from './pagination'
import {
  SortParamListSchema,
  FilterParamListSchema,
  filtersToPrismaWhere,
  buildOrderBy,
} from './query'

describe('pagination', () => {
  it('coerces string query values for offset pagination', () => {
    const result = OffsetPaginationInputSchema.parse({ page: '3', perPage: '50' })
    expect(result.page).toBe(3)
    expect(result.perPage).toBe(50)
  })

  it('rejects invalid perPage values', () => {
    const result = OffsetPaginationInputSchema.safeParse({ page: '1', perPage: '500' })
    expect(result.success).toBe(false)
  })

  it('applies defaults when fields are missing', () => {
    const result = OffsetPaginationInputSchema.parse({})
    expect(result.page).toBe(1)
    expect(result.perPage).toBe(20)
  })

  it('parses offset pagination into limit/offset', () => {
    const parsed = parseOffset({ page: 3, perPage: 10 })
    expect(parsed.offset).toBe(20)
    expect(parsed.limit).toBe(10)
  })

  it('builds offset meta with total and hasMore', () => {
    const meta = buildOffsetMeta({ page: 2, perPage: 10 }, 47)
    expect(meta).toMatchObject({ mode: 'offset', page: 2, perPage: 10, total: 47, totalPages: 5, hasMore: true })
  })

  it('encodes and decodes cursors', () => {
    const encoded = CursorCodec.encode('2026-01-01T00:00:00.000Z')
    const decoded = CursorCodec.decode(encoded)
    expect(decoded).toBe('2026-01-01T00:00:00.000Z')
  })

  it('parses cursor pagination input', () => {
    const encoded = CursorCodec.encode('item-1')
    const parsed = CursorPaginationInputSchema.parse({ cursor: encoded, limit: '5' })
    expect(parsed.cursor).toBe(encoded)
    expect(parsed.limit).toBe(5)
  })

  it('builds cursor meta with nextCursor and hasMore', async () => {
    const items = [
      { id: 'a', createdAt: new Date('2026-01-01') },
      { id: 'b', createdAt: new Date('2026-01-02') },
      { id: 'c', createdAt: new Date('2026-01-03') },
    ]
    const { items: visible, meta } = await buildCursorMetaAsync(
      items,
      2,
      i => i.id,
    )
    expect(visible).toHaveLength(2)
    expect(meta.mode).toBe('cursor')
    expect(meta.hasMore).toBe(true)
    expect(meta.nextCursor).toBeTruthy()
  })
})

describe('query', () => {
  it('parses a single sort param', () => {
    const parsed = SortParamListSchema.parse('-createdAt')
    expect(parsed).toEqual([{ field: 'createdAt', direction: 'desc' }])
  })

  it('parses a comma-separated sort list', () => {
    const parsed = SortParamListSchema.parse('-createdAt,-name')
    expect(parsed).toEqual([
      { field: 'createdAt', direction: 'desc' },
      { field: 'name', direction: 'desc' },
    ])
  })

  it('rejects invalid sort fields', () => {
    expect(() => SortParamListSchema.parse('1invalid')).toThrow()
  })

  it('builds Prisma orderBy from sort array', () => {
    const out = buildOrderBy([{ field: 'price', direction: 'desc' }, { field: 'name', direction: 'asc' }])
    expect(out).toEqual({ price: 'desc', name: 'asc' })
  })

  it('parses a single filter param', () => {
    const parsed = FilterParamListSchema.parse('status:eq:active')
    expect(parsed).toEqual([{ field: 'status', operator: 'eq', value: 'active' }])
  })

  it('parses an in-filter as a list', () => {
    const parsed = FilterParamListSchema.parse(['status:in:active,pending'])
    expect(parsed[0]?.value).toEqual(['active', 'pending'])
  })

  it('parses a between-filter as a two-value list', () => {
    const parsed = FilterParamListSchema.parse(['price:between:10,20'])
    expect(parsed[0]?.operator).toBe('between')
    expect(parsed[0]?.value).toEqual(['10', '20'])
  })

  it('parses is_null and is_not_null', () => {
    const parsed = FilterParamListSchema.parse('deletedAt:is_null')
    expect(parsed[0]?.operator).toBe('is_null')
  })

  it('converts filters to Prisma where clauses', () => {
    const parsed = FilterParamListSchema.parse('status:eq:active,price:gte:100')
    const where = filtersToPrismaWhere(parsed)
    expect(where).toEqual({ status: 'active', price: { gte: '100' } })
  })

  it('handles nested field paths', () => {
    const parsed = FilterParamListSchema.parse('customer.email:eq:a@b.com')
    const where = filtersToPrismaWhere(parsed)
    expect(where).toEqual({ customer: { email: 'a@b.com' } })
  })

  it('converts icontains to Prisma mode insensitive', () => {
    const parsed = FilterParamListSchema.parse('name:icontains:oak')
    const where = filtersToPrismaWhere(parsed)
    expect(where).toEqual({ name: { contains: 'oak', mode: 'insensitive' } })
  })
})

describe('z schema registry integration', () => {
  const SampleSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1),
  })

  it('produces a valid OpenAPI object schema from a Zod object', async () => {
    const { zodToOpenApi } = await import('./../validation/zod-to-openapi')
    const out = zodToOpenApi(SampleSchema)
    expect(out.type).toBe('object')
    expect(out.required).toEqual(['id', 'name'])
  })
})
