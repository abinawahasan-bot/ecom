import { z } from 'zod'

export const SortDirectionSchema = z.enum(['asc', 'desc']).default('asc')

export const SortParamSchema = z
  .string()
  .min(1)
  .max(128)
  .transform((value, ctx): ParsedSort => {
    const parts = value.startsWith('-') ? [value.slice(1), 'desc'] : [value, 'asc']
    if (parts[0]!.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Sort field is required' })
      return z.NEVER
    }
    if (!/^[a-zA-Z][a-zA-Z0-9_.]{0,63}$/.test(parts[0]!)) {
      ctx.addIssue({ code: 'custom', message: 'Invalid sort field' })
      return z.NEVER
    }
    return { field: parts[0]!, direction: parts[1] as 'asc' | 'desc' }
  })

export const SortParamListSchema = z
  .union([z.string(), z.array(z.string())])
  .default('createdAt:desc')
  .transform(value => {
    const list = Array.isArray(value) ? value : value.split(',').map(s => s.trim()).filter(Boolean)
    return list.map(entry => SortParamSchema.parse(entry))
  })

export interface ParsedSort {
  field: string
  direction: 'asc' | 'desc'
}

export function buildOrderBy(sorts: ParsedSort[]): Record<string, 'asc' | 'desc'> {
  if (sorts.length === 0) return { createdAt: 'desc' }
  const out: Record<string, 'asc' | 'desc'> = {}
  for (const s of sorts) out[s.field] = s.direction
  return out
}

export const FilterOperatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'nin',
  'contains',
  'icontains',
  'starts_with',
  'ends_with',
  'is_null',
  'is_not_null',
  'between',
])

export type FilterOperator = z.infer<typeof FilterOperatorSchema>

export interface ParsedFilter {
  field: string
  operator: FilterOperator
  value: string | number | boolean | null | Array<string | number>
}

export const FilterParamSchema = z
  .string()
  .min(1)
  .max(256)
  .transform((value, ctx): ParsedFilter => {
    const colonIndex = value.indexOf(':')
    if (colonIndex === -1) {
      ctx.addIssue({ code: 'custom', message: 'Filter must be in the form field:operator:value' })
      return z.NEVER
    }
    const fieldPart = value.slice(0, colonIndex)
    const restPart = value.slice(colonIndex + 1)
    const operatorIndex = restPart.indexOf(':')
    const op = operatorIndex === -1 ? restPart : restPart.slice(0, operatorIndex)
    const valuePart = operatorIndex === -1 ? '' : restPart.slice(operatorIndex + 1)

    if (!/^[a-zA-Z][a-zA-Z0-9_.]{0,63}$/.test(fieldPart)) {
      ctx.addIssue({ code: 'custom', message: 'Invalid filter field' })
      return z.NEVER
    }
    const opResult = FilterOperatorSchema.safeParse(op)
    if (!opResult.success) {
      ctx.addIssue({ code: 'custom', message: 'Invalid filter operator' })
      return z.NEVER
    }
    if (opResult.data === 'is_null' || opResult.data === 'is_not_null') {
      return { field: fieldPart, operator: opResult.data, value: null }
    }
    if (opResult.data === 'in' || opResult.data === 'nin') {
      const list = valuePart.split(',').map(s => s.trim()).filter(Boolean)
      if (list.length === 0) {
        ctx.addIssue({ code: 'custom', message: 'in/ nin filters require a comma-separated list' })
        return z.NEVER
      }
      return { field: fieldPart, operator: opResult.data, value: list }
    }
    if (opResult.data === 'between') {
      const list = valuePart.split(',').map(s => s.trim())
      if (list.length !== 2) {
        ctx.addIssue({ code: 'custom', message: 'between requires two values' })
        return z.NEVER
      }
      return { field: fieldPart, operator: opResult.data, value: list }
    }
    if (valuePart === '') {
      ctx.addIssue({ code: 'custom', message: 'Filter value is required' })
      return z.NEVER
    }
    return { field: fieldPart, operator: opResult.data, value: valuePart }
  })

export const FilterParamListSchema = z
  .union([z.string(), z.array(z.string())])
  .default([])
  .transform(value => {
    const list = Array.isArray(value) ? value : value.split(',').map(s => s.trim()).filter(Boolean)
    return list.map(entry => FilterParamSchema.parse(entry))
  })

export interface FilterToPrisma {
  [key: string]: unknown
}

export function filtersToPrismaWhere(filters: ParsedFilter[]): FilterToPrisma {
  if (filters.length === 0) return {}
  const out: FilterToPrisma = {}
  for (const filter of filters) {
    const path = filter.field.split('.')
    if (path.length > 1) {
      let cursor: Record<string, unknown> = out
      for (let i = 0; i < path.length - 1; i++) {
        const seg = path[i]!
        if (!(seg in cursor) || typeof cursor[seg] !== 'object' || cursor[seg] === null) {
          cursor[seg] = {}
        }
        cursor = cursor[seg] as Record<string, unknown>
      }
      cursor[path[path.length - 1]!] = operatorToPrisma(filter)
    } else {
      out[filter.field] = operatorToPrisma(filter)
    }
  }
  return out
}

function operatorToPrisma(filter: ParsedFilter): unknown {
  switch (filter.operator) {
    case 'eq':
      return filter.value
    case 'neq':
      return { not: filter.value }
    case 'gt':
      return { gt: filter.value }
    case 'gte':
      return { gte: filter.value }
    case 'lt':
      return { lt: filter.value }
    case 'lte':
      return { lte: filter.value }
    case 'in':
      return { in: Array.isArray(filter.value) ? filter.value : [filter.value] }
    case 'nin':
      return { notIn: Array.isArray(filter.value) ? filter.value : [filter.value] }
    case 'contains':
      return { contains: filter.value, mode: 'insensitive' }
    case 'icontains':
      return { contains: filter.value, mode: 'insensitive' }
    case 'starts_with':
      return { startsWith: filter.value, mode: 'insensitive' }
    case 'ends_with':
      return { endsWith: filter.value, mode: 'insensitive' }
    case 'is_null':
      return null
    case 'is_not_null':
      return { not: null }
    case 'between': {
      if (!Array.isArray(filter.value) || filter.value.length !== 2) {
        return filter.value
      }
      return { gte: filter.value[0], lte: filter.value[1] }
    }
    default:
      return filter.value
  }
}

export const QuerySearchSchema = z
  .string()
  .trim()
  .min(1)
  .max(256)
  .transform(s => s.replace(/[%_]/g, (c) => `\\${c}`))
  .optional()
