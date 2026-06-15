import type { OpenApiSchema, ZodToOpenApiOptions } from '../validation/zod-to-openapi'
import { zodToOpenApi } from '../validation/zod-to-openapi'

export interface OpenApiDocument {
  openapi: '3.1.0'
  info: OpenApiInfo
  servers: OpenApiServer[]
  tags: OpenApiTag[]
  paths: Record<string, OpenApiPathItem>
  components: OpenApiComponents
  security: OpenApiSecurityRequirement[]
  webhooks?: Record<string, OpenApiPathItem>
  externalDocs?: OpenApiExternalDocs
}

export interface OpenApiInfo {
  title: string
  version: string
  description?: string
  termsOfService?: string
  contact?: OpenApiContact
  license?: OpenApiLicense
  'x-logo'?: { url: string; backgroundColor?: string; altText?: string }
}

export interface OpenApiContact {
  name: string
  url?: string
  email?: string
}

export interface OpenApiLicense {
  name: string
  url?: string
}

export interface OpenApiServer {
  url: string
  description?: string
  variables?: Record<string, { default: string; description?: string; enum?: string[] }>
}

export interface OpenApiTag {
  name: string
  description?: string
  externalDocs?: OpenApiExternalDocs
  'x-order'?: number
}

export interface OpenApiExternalDocs {
  url: string
  description?: string
}

export interface OpenApiPathItem {
  summary?: string
  description?: string
  get?: OpenApiOperation
  post?: OpenApiOperation
  put?: OpenApiOperation
  patch?: OpenApiOperation
  delete?: OpenApiOperation
  options?: OpenApiOperation
  head?: OpenApiOperation
  trace?: OpenApiOperation
  parameters?: OpenApiParameter[]
  servers?: OpenApiServer[]
}

export interface OpenApiOperation {
  tags?: string[]
  summary?: string
  description?: string
  operationId?: string
  parameters?: OpenApiParameter[]
  requestBody?: OpenApiRequestBody
  responses: Record<string, OpenApiResponse>
  security?: OpenApiSecurityRequirement[]
  deprecated?: boolean
  servers?: OpenApiServer[]
  'x-code-samples'?: Array<{ lang: string; source: string; label?: string }>
}

export interface OpenApiParameter {
  name: string
  in: 'query' | 'header' | 'path' | 'cookie'
  description?: string
  required?: boolean
  deprecated?: boolean
  schema: OpenApiSchema
  example?: unknown
  examples?: Record<string, { value: unknown; summary?: string; description?: string }>
}

export interface OpenApiRequestBody {
  description?: string
  required?: boolean
  content: Record<string, OpenApiMediaType>
}

export interface OpenApiResponse {
  description: string
  headers?: Record<string, OpenApiHeader>
  content?: Record<string, OpenApiMediaType>
  links?: Record<string, OpenApiLink>
}

export interface OpenApiHeader {
  description?: string
  required?: boolean
  deprecated?: boolean
  schema: OpenApiSchema
}

export interface OpenApiMediaType {
  schema: OpenApiSchema
  example?: unknown
  examples?: Record<string, { value: unknown; summary?: string; description?: string }>
  encoding?: Record<string, OpenApiEncoding>
}

export interface OpenApiEncoding {
  contentType?: string
  headers?: Record<string, OpenApiHeader>
  style?: string
  explode?: boolean
  allowReserved?: boolean
}

export interface OpenApiLink {
  operationRef?: string
  operationId?: string
  parameters?: Record<string, unknown>
  requestBody?: unknown
  description?: string
  server?: OpenApiServer
}

export interface OpenApiComponents {
  schemas: Record<string, OpenApiSchema>
  responses?: Record<string, OpenApiResponse>
  parameters?: Record<string, OpenApiParameter>
  examples?: Record<string, { value: unknown; summary?: string; description?: string }>
  requestBodies?: Record<string, OpenApiRequestBody>
  headers?: Record<string, OpenApiHeader>
  securitySchemes: Record<string, OpenApiSecurityScheme>
  links?: Record<string, OpenApiLink>
  callbacks?: Record<string, Record<string, OpenApiPathItem>>
}

export interface OpenApiSecurityScheme {
  type: 'apiKey' | 'http' | 'oauth2' | 'openIdConnect' | 'mutualTLS'
  description?: string
  name?: string
  in?: 'query' | 'header' | 'cookie'
  scheme?: 'bearer' | 'basic' | 'digest' | 'hoba' | 'mutual' | 'negotiate' | 'oauth' | 'oauth2' | 'scram-sha-1' | 'scram-sha-256' | 'scram-sha-512'
  bearerFormat?: string
  flows?: unknown
  openIdConnectUrl?: string
}

export type OpenApiSecurityRequirement = Record<string, ReadonlyArray<string>>

export class OpenApiBuilder {
  private document: OpenApiDocument
  private definitions: Map<string, OpenApiSchema>

  constructor(info: OpenApiInfo) {
    this.document = {
      openapi: '3.1.0',
      info,
      servers: [],
      tags: [],
      paths: {},
      components: { schemas: {}, securitySchemes: {} },
      security: [],
    }
    this.definitions = new Map()
  }

  addServer(server: OpenApiServer): this {
    this.document.servers.push(server)
    return this
  }

  addTag(tag: OpenApiTag): this {
    if (!this.document.tags.find(t => t.name === tag.name)) {
      this.document.tags.push(tag)
    }
    return this
  }

  addSchema(name: string, schema: z.ZodType<unknown> | OpenApiSchema): this {
    const isZod = (s: unknown): s is z.ZodType<unknown> => {
      if (typeof s !== 'object' || s === null) return false
      const obj = s as { _def?: { typeName?: unknown }; typeName?: unknown; parse?: unknown }
      return Boolean(obj._def?.typeName) || (typeof obj.typeName === 'string' && typeof obj.parse === 'function')
    }
    const converted = isZod(schema)
      ? zodToOpenApi(schema, { definitions: this.definitions })
      : (schema as OpenApiSchema)
    this.definitions.set(name, converted)
    this.document.components.schemas[name] = converted
    return this
  }

  addSecurityScheme(name: string, scheme: OpenApiSecurityScheme): this {
    this.document.components.securitySchemes[name] = scheme
    return this
  }

  setDefaultSecurity(security: OpenApiSecurityRequirement): this {
    this.document.security = [security]
    return this
  }

  addPath(path: string, methods: Partial<OpenApiPathItem>): this {
    const existing = this.document.paths[path] ?? {}
    this.document.paths[path] = { ...existing, ...methods }
    return this
  }

  setExternalDocs(docs: OpenApiExternalDocs): this {
    this.document.externalDocs = docs
    return this
  }

  setWebhooks(webhooks: Record<string, OpenApiPathItem>): this {
    this.document.webhooks = webhooks
    return this
  }

  build(): OpenApiDocument {
    for (const [name, schema] of this.definitions) {
      this.document.components.schemas[name] = schema
    }
    return this.document
  }
}

export function buildEnvelopeSchema(dataSchema: OpenApiSchema): OpenApiSchema {
  return {
    type: 'object',
    required: ['data', 'meta'],
    properties: {
      data: dataSchema,
      meta: { $ref: '#/components/schemas/ApiMeta' },
    },
  }
}

export const ApiMetaSchema: OpenApiSchema = {
  type: 'object',
  required: ['requestId', 'timestamp', 'apiVersion'],
  properties: {
    requestId: { type: 'string', format: 'uuid', description: 'Server-generated request identifier.' },
    timestamp: { type: 'string', format: 'date-time' },
    apiVersion: { type: 'string', example: '1' },
    traceId: { type: 'string', description: 'W3C trace context traceparent.' },
    pagination: { $ref: '#/components/schemas/ApiPagination' },
    rateLimit: { $ref: '#/components/schemas/ApiRateLimit' },
    deprecation: { $ref: '#/components/schemas/ApiDeprecation' },
    links: { type: 'object', additionalProperties: { type: 'string', format: 'uri-reference' } },
  },
}

export const ApiPaginationSchema: OpenApiSchema = {
  type: 'object',
  required: ['mode', 'hasMore'],
  properties: {
    mode: { type: 'string', enum: ['cursor', 'offset'] },
    page: { type: 'integer', minimum: 1 },
    perPage: { type: 'integer', minimum: 1, maximum: 100 },
    total: { type: 'integer', minimum: 0 },
    totalPages: { type: 'integer', minimum: 0 },
    nextCursor: { type: ['string', 'null'] },
    prevCursor: { type: ['string', 'null'] },
    hasMore: { type: 'boolean' },
  },
}

export const ApiRateLimitSchema: OpenApiSchema = {
  type: 'object',
  required: ['limit', 'remaining', 'reset', 'window'],
  properties: {
    limit: { type: 'integer', minimum: 1 },
    remaining: { type: 'integer', minimum: 0 },
    reset: { type: 'integer', minimum: 0, description: 'Seconds until window reset.' },
    window: { type: 'string', enum: ['1s', '10s', '1m', '15m', '1h', '1d'] },
  },
}

export const ApiDeprecationSchema: OpenApiSchema = {
  type: 'object',
  required: ['deprecatedAt', 'sunsetAt'],
  properties: {
    deprecatedAt: { type: 'string', format: 'date-time' },
    sunsetAt: { type: 'string', format: 'date-time' },
    successor: { type: 'string' },
    migrationGuide: { type: 'string', format: 'uri-reference' },
  },
}

export const ApiErrorSchema: OpenApiSchema = {
  type: 'object',
  required: ['code', 'message', 'status', 'safe', 'timestamp'],
  properties: {
    code: { type: 'string', example: 'NOT_FOUND' },
    message: { type: 'string' },
    status: { type: 'integer', example: 404 },
    safe: { type: 'boolean' },
    requestId: { type: 'string', format: 'uuid' },
    traceId: { type: 'string' },
    path: { type: 'string' },
    timestamp: { type: 'string', format: 'date-time' },
    errors: {
      type: 'array',
      items: { $ref: '#/components/schemas/ApiFieldError' },
    },
    context: { type: 'object', additionalProperties: true },
    docs: { type: 'string', format: 'uri-reference' },
  },
}

export const ApiErrorEnvelopeSchema: OpenApiSchema = {
  type: 'object',
  required: ['error', 'meta'],
  properties: {
    error: { $ref: '#/components/schemas/ApiError' },
    meta: { $ref: '#/components/schemas/ApiMeta' },
  },
}

export const ApiFieldErrorSchema: OpenApiSchema = {
  type: 'object',
  required: ['path', 'code', 'message'],
  properties: {
    path: { type: 'string' },
    code: { type: 'string' },
    message: { type: 'string' },
    expected: { type: 'string' },
    received: {},
    keys: { type: 'array', items: { type: 'string' } },
  },
}

import { z } from 'zod'
export type { OpenApiSchema, ZodToOpenApiOptions }
