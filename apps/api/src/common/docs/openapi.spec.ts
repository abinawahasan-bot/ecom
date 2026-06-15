import { describe, it, expect, beforeEach } from 'vitest'
import { z } from 'zod'
import { OpenApiBuilder } from './openapi'
import { OpenApiRouteRegistry } from './openapi-routes'
import { applyRoutesToDocument } from './openapi-routes'
import { createBaseOpenApiBuilder } from './openapi-builder.factory'

describe('OpenApiBuilder', () => {
  it('produces a valid OpenAPI 3.1 document skeleton', () => {
    const builder = new OpenApiBuilder({
      title: 'Test API',
      version: '1.0.0',
    })
    const doc = builder.build()
    expect(doc.openapi).toBe('3.1.0')
    expect(doc.info.title).toBe('Test API')
    expect(doc.info.version).toBe('1.0.0')
    expect(doc.paths).toEqual({})
    expect(doc.components.schemas).toEqual({})
  })

  it('adds a Zod schema to components', () => {
    const builder = new OpenApiBuilder({ title: 'Test', version: '1.0.0' })
    builder.addSchema('User', z.object({ id: z.string().uuid(), email: z.string().email() }))
    const doc = builder.build()
    expect(doc.components.schemas['User']).toMatchObject({ type: 'object', required: ['id', 'email'] })
  })

  it('adds a security scheme', () => {
    const builder = new OpenApiBuilder({ title: 'Test', version: '1.0.0' })
    builder.addSecurityScheme('BearerAuth', { type: 'http', scheme: 'bearer' })
    const doc = builder.build()
    expect(doc.components.securitySchemes['BearerAuth']).toMatchObject({ type: 'http', scheme: 'bearer' })
  })

  it('adds tags without duplicating', () => {
    const builder = new OpenApiBuilder({ title: 'Test', version: '1.0.0' })
    builder.addTag({ name: 'Auth' })
    builder.addTag({ name: 'Auth' })
    builder.addTag({ name: 'Catalog' })
    const doc = builder.build()
    expect(doc.tags).toHaveLength(2)
  })

  it('returns the full factory-built base document', () => {
    const builder = createBaseOpenApiBuilder()
    const doc = builder.build()
    expect(doc.components.securitySchemes['BearerAuth']).toBeDefined()
    expect(doc.components.securitySchemes['CustomerCookie']).toBeDefined()
    expect(doc.components.securitySchemes['AdminBearer']).toBeDefined()
    expect(doc.components.securitySchemes['WebhookSignature']).toBeDefined()
    expect(doc.components.schemas['ApiError']).toBeDefined()
    expect(doc.components.schemas['ApiMeta']).toBeDefined()
    expect(doc.tags.length).toBeGreaterThanOrEqual(14)
  })
})

describe('OpenApiRouteRegistry', () => {
  let registry: OpenApiRouteRegistry

  beforeEach(() => {
    registry = new OpenApiRouteRegistry()
  })

  it('converts a route to a path item', () => {
    registry.register({
      method: 'post',
      path: '/v1/test',
      operation: {
        summary: 'Test endpoint',
        operationId: 'test',
        body: { schema: z.object({ name: z.string() }) },
        responses: { '200': { description: 'OK', schema: z.object({ id: z.string() }) } },
      },
    })
    const paths = registry.toPaths()
    expect(paths['/v1/test']?.post).toBeDefined()
    expect(paths['/v1/test']?.post?.operationId).toBe('test')
    expect(paths['/v1/test']?.post?.requestBody).toBeDefined()
    expect(paths['/v1/test']?.post?.responses['200']).toBeDefined()
  })

  it('merges multiple methods on the same path', () => {
    registry.register({
      method: 'get',
      path: '/v1/test',
      operation: { summary: 'List', responses: { '200': { description: 'OK' } } },
    })
    registry.register({
      method: 'post',
      path: '/v1/test',
      operation: { summary: 'Create', responses: { '201': { description: 'Created' } } },
    })
    const paths = registry.toPaths()
    expect(paths['/v1/test']?.get).toBeDefined()
    expect(paths['/v1/test']?.post).toBeDefined()
  })

  it('applies routes to a base document', () => {
    registry.register({
      method: 'get',
      path: '/v1/health',
      operation: { summary: 'Health', responses: { '200': { description: 'OK' } } },
    })
    const base = new OpenApiBuilder({ title: 'Test', version: '1.0.0' }).build()
    const merged = applyRoutesToDocument(base, registry)
    expect(merged.paths['/v1/health']).toBeDefined()
  })

  it('attaches path parameters when defined', () => {
    registry.register({
      method: 'get',
      path: '/v1/orders/{orderId}',
      operation: {
        summary: 'Get order',
        pathParams: { name: 'orderId', schema: z.string().uuid() },
        responses: { '200': { description: 'OK' } },
      },
    })
    const paths = registry.toPaths()
    const params = paths['/v1/orders/{orderId}']?.get?.parameters
    expect(params?.some(p => p.name === 'orderId' && p.in === 'path')).toBe(true)
  })

  it('attaches query and header parameters', () => {
    registry.register({
      method: 'get',
      path: '/v1/orders',
      operation: {
        summary: 'List orders',
        queryParams: [
          { name: 'page', schema: z.number().int().min(1) },
          { name: 'status', schema: z.string() },
        ],
        headerParams: [{ name: 'x-idempotency-key', schema: z.string() }],
        responses: { '200': { description: 'OK' } },
      },
    })
    const paths = registry.toPaths()
    const params = paths['/v1/orders']?.get?.parameters
    expect(params?.some(p => p.name === 'page' && p.in === 'query')).toBe(true)
    expect(params?.some(p => p.name === 'status' && p.in === 'query')).toBe(true)
    expect(params?.some(p => p.name === 'x-idempotency-key' && p.in === 'header')).toBe(true)
  })
})
