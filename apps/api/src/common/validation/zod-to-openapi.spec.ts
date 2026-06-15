import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { zodToOpenApi, type OpenApiSchema } from './zod-to-openapi'

describe('zodToOpenApi', () => {
  it('converts a primitive string with min/max length', () => {
    const out = zodToOpenApi(z.string().min(2).max(20))
    expect(out).toMatchObject({ type: 'string', minLength: 2, maxLength: 20 })
  })

  it('converts an integer with min/max', () => {
    const out = zodToOpenApi(z.number().int().min(1).max(100))
    expect(out).toMatchObject({ type: 'integer', minimum: 1, maximum: 100 })
  })

  it('converts a uuid string to format=uuid', () => {
    const out = zodToOpenApi(z.string().uuid())
    expect(out).toMatchObject({ type: 'string', format: 'uuid' })
  })

  it('converts an email string to format=email', () => {
    const out = zodToOpenApi(z.string().email())
    expect(out).toMatchObject({ type: 'string', format: 'email' })
  })

  it('converts a datetime string to format=date-time', () => {
    const out = zodToOpenApi(z.string().datetime())
    expect(out).toMatchObject({ type: 'string', format: 'date-time' })
  })

  it('converts an enum to type=string with enum values', () => {
    const out = zodToOpenApi(z.enum(['asc', 'desc']))
    expect(out).toMatchObject({ type: 'string', enum: ['asc', 'desc'] })
  })

  it('converts a literal', () => {
    const out = zodToOpenApi(z.literal('pending'))
    expect(out).toMatchObject({ const: 'pending', enum: ['pending'] })
  })

  it('converts an array of strings', () => {
    const out = zodToOpenApi(z.array(z.string()).min(1).max(5))
    expect(out).toMatchObject({ type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 5 })
  })

  it('converts a nested object with required fields', () => {
    const out = zodToOpenApi(
      z.object({
        id: z.string().uuid(),
        name: z.string(),
        age: z.number().int().optional(),
      }),
    )
    expect(out).toMatchObject({
      type: 'object',
      required: ['id', 'name'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        age: { type: 'integer' },
      },
    })
  })

  it('preserves default values', () => {
    const out = zodToOpenApi(z.object({ perPage: z.number().int().default(20) }))
    expect((out as OpenApiSchema).properties).toMatchObject({
      perPage: { type: 'integer', default: 20 },
    })
  })

  it('converts nullable schemas', () => {
    const out = zodToOpenApi(z.string().nullable())
    expect(out).toMatchObject({ type: 'string', nullable: true })
  })

  it('converts a union to anyOf', () => {
    const out = zodToOpenApi(z.union([z.string(), z.number()]))
    expect(out).toMatchObject({ anyOf: [{ type: 'string' }, { type: 'number' }] })
  })

  it('converts a record', () => {
    const out = zodToOpenApi(z.record(z.string(), z.number()))
    expect(out).toMatchObject({ type: 'object', additionalProperties: { type: 'number' } })
  })

  it('converts an effect (transform) to the underlying schema', () => {
    const out = zodToOpenApi(z.string().email().toLowerCase())
    expect(out).toMatchObject({ type: 'string', format: 'email' })
  })

  it('handles recursive schemas without infinite loops', () => {
    type Category = { id: string; children: Category[] }
    const CategorySchema: z.ZodType<Category> = z.lazy(() =>
      z.object({
        id: z.string(),
        children: z.array(CategorySchema),
      }),
    )
    const out = zodToOpenApi(CategorySchema)
    expect(out).toMatchObject({ type: 'object' })
  })
})
