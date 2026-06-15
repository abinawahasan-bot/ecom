import type { OpenApiDocument, OpenApiOperation, OpenApiParameter, OpenApiPathItem, OpenApiRequestBody, OpenApiResponse } from './openapi'
import { z } from 'zod'
import { zodToOpenApi, type OpenApiSchema } from '../validation/zod-to-openapi'

export interface OpenApiRouteRegistration {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete' | 'options' | 'head' | 'trace'
  path: string
  operation: OpenApiOperationInput
}

export interface OpenApiOperationInput {
  tags?: string[]
  summary: string
  description?: string
  operationId?: string
  pathParams?: ParamSchema | ParamSchema[]
  queryParams?: ParamSchema | ParamSchema[]
  headerParams?: ParamSchema | ParamSchema[]
  cookieParams?: ParamSchema | ParamSchema[]
  body?: BodySchema
  responses: Record<string, ResponseSchema>
  security?: OpenApiOperation['security']
  deprecated?: boolean
  codeSamples?: Array<{ lang: string; source: string; label?: string }>
}

export interface ParamSchema {
  name: string
  in?: 'query' | 'path' | 'header' | 'cookie'
  description?: string
  required?: boolean
  deprecated?: boolean
  schema: z.ZodType<unknown> | OpenApiSchema
  example?: unknown
}

export interface BodySchema {
  description?: string
  required?: boolean
  schema: z.ZodType<unknown> | OpenApiSchema
  example?: unknown
  examples?: Record<string, { value: unknown; summary?: string; description?: string }>
  contentType?: string
}

export interface ResponseSchema {
  description: string
  schema?: z.ZodType<unknown> | OpenApiSchema
  headers?: Record<string, { description?: string; required?: boolean; schema: z.ZodType<unknown> | OpenApiSchema }>
  example?: unknown
}

export class OpenApiRouteRegistry {
  private readonly routes: OpenApiRouteRegistration[] = []

  register(route: OpenApiRouteRegistration): void {
    this.routes.push(route)
  }

  toPaths(): Record<string, OpenApiPathItem> {
    const paths: Record<string, OpenApiPathItem> = {}
    for (const route of this.routes) {
      const item: OpenApiPathItem = paths[route.path] ?? {}
      const operation = this.buildOperation(route.operation)
      item[route.method] = operation
      const ownParams = (operation.parameters ?? []).filter(p => p.in === 'path')
      const existing = item.parameters ?? []
      const merged = [...existing]
      for (const op of ownParams) {
        if (!merged.find(p => p.name === op.name && p.in === op.in)) merged.push(op)
      }
      item.parameters = merged
      paths[route.path] = item
    }
    return paths
  }

  list(): ReadonlyArray<OpenApiRouteRegistration> {
    return this.routes
  }

  private buildOperation(input: OpenApiOperationInput): OpenApiOperation {
    const parameters: OpenApiParameter[] = []
    if (input.pathParams) {
      const list = Array.isArray(input.pathParams) ? input.pathParams : [input.pathParams]
      for (const p of list) parameters.push(this.toParameter({ ...p, in: 'path', required: true }))
    }
    if (input.queryParams) {
      const list = Array.isArray(input.queryParams) ? input.queryParams : [input.queryParams]
      for (const p of list) parameters.push(this.toParameter({ ...p, in: 'query' }))
    }
    if (input.headerParams) {
      const list = Array.isArray(input.headerParams) ? input.headerParams : [input.headerParams]
      for (const p of list) parameters.push(this.toParameter({ ...p, in: 'header' }))
    }
    if (input.cookieParams) {
      const list = Array.isArray(input.cookieParams) ? input.cookieParams : [input.cookieParams]
      for (const p of list) parameters.push(this.toParameter({ ...p, in: 'cookie' }))
    }

    const op: OpenApiOperation = {
      ...(input.tags ? { tags: input.tags } : {}),
      ...(input.summary ? { summary: input.summary } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...(input.operationId ? { operationId: input.operationId } : {}),
      parameters,
      responses: this.toResponses(input.responses),
      ...(input.security ? { security: input.security } : {}),
      ...(input.deprecated !== undefined ? { deprecated: input.deprecated } : {}),
      ...(input.codeSamples ? { 'x-code-samples': input.codeSamples } : {}),
    }

    if (input.body) {
      const body = this.toRequestBody(input.body)
      op.requestBody = body
    }
    return op
  }

  private toParameter(p: ParamSchema): OpenApiParameter {
    const schema = this.toOpenApiSchema(p.schema)
    const param: OpenApiParameter = {
      name: p.name,
      in: p.in ?? 'query',
      schema,
      ...(p.description ? { description: p.description } : {}),
      ...(p.required !== undefined ? { required: p.required } : {}),
      ...(p.deprecated ? { deprecated: p.deprecated } : {}),
      ...(p.example !== undefined ? { example: p.example } : {}),
    }
    return param
  }

  private toRequestBody(body: BodySchema): OpenApiRequestBody {
    const schema = this.toOpenApiSchema(body.schema)
    return {
      ...(body.description ? { description: body.description } : {}),
      required: body.required ?? true,
      content: {
        [body.contentType ?? 'application/json']: {
          schema,
          ...(body.example !== undefined ? { example: body.example } : {}),
          ...(body.examples ? { examples: body.examples } : {}),
        },
      },
    }
  }

  private toResponses(responses: Record<string, ResponseSchema>): Record<string, OpenApiResponse> {
    const out: Record<string, OpenApiResponse> = {}
    for (const [status, res] of Object.entries(responses)) {
      const r: OpenApiResponse = { description: res.description }
      if (res.schema) {
        r.content = {
          'application/json': {
            schema: this.toOpenApiSchema(res.schema),
            ...(res.example !== undefined ? { example: res.example } : {}),
          },
        }
      }
      if (res.headers) {
        r.headers = {}
        for (const [name, header] of Object.entries(res.headers)) {
          r.headers[name] = {
            ...(header.description ? { description: header.description } : {}),
            ...(header.required ? { required: header.required } : {}),
            schema: this.toOpenApiSchema(header.schema),
          }
        }
      }
      out[status] = r
    }
    return out
  }

  private toOpenApiSchema(schema: z.ZodType<unknown> | OpenApiSchema): OpenApiSchema {
    if (typeof schema === 'object' && schema !== null) {
      const obj = schema as { _def?: { typeName?: unknown }; typeName?: unknown; parse?: unknown }
      if (obj._def?.typeName || (typeof obj.typeName === 'string' && typeof obj.parse === 'function')) {
        return zodToOpenApi(schema as z.ZodType<unknown>)
      }
    }
    return schema as OpenApiSchema
  }
}

export function applyRoutesToDocument(doc: OpenApiDocument, routes: OpenApiRouteRegistry): OpenApiDocument {
  const paths = routes.toPaths()
  return { ...doc, paths: { ...doc.paths, ...paths } }
}
