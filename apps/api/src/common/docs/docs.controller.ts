import { Controller, Get, Header, Inject } from '@nestjs/common'
import { Public } from '../auth/decorators/public.decorator'
import { OpenApiRouteRegistry } from './openapi-routes'
import { OpenApiBuilder, type OpenApiDocument } from './openapi'
import { createBaseOpenApiBuilder } from './openapi-builder.factory'
import { ERROR_DOCS_TABLE } from './error-docs'
import { isDomainError, HTTP_STATUS } from '@ecom/errors'

type BuilderFactory = () => OpenApiBuilder

@Controller({ path: 'docs', version: '1' })
export class DocsController {
  constructor(
    private readonly registry: OpenApiRouteRegistry,
    @Inject('OPENAPI_BUILDER_FACTORY') private readonly builderFactory: BuilderFactory,
  ) {}

  @Public()
  @Get('openapi.json')
  @Header('Content-Type', 'application/json; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  getOpenApiJson(): OpenApiDocument {
    const builder = this.builderFactory()
    const built = builder.build()
    return applyRoutesToDocument(built, this.registry)
  }

  @Public()
  @Get('openapi.yaml')
  @Header('Content-Type', 'application/yaml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  getOpenApiYaml(): string {
    const json = this.getOpenApiJson()
    return toYaml(json)
  }

  @Public()
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  getSwaggerUi(): string {
    return SWAGGER_UI_HTML
  }

  @Public()
  @Get('redoc')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  getRedoc(): string {
    return REDOC_HTML
  }

  @Public()
  @Get('errors')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  getErrorDocs(): string {
    return ERROR_DOCS_TABLE
  }

  @Public()
  @Get('health')
  @Header('Content-Type', 'application/json')
  health(): { ok: true; codes: number } {
    return { ok: true, codes: Object.keys(HTTP_STATUS).length }
  }
}

function applyRoutesToDocument(doc: OpenApiDocument, routes: OpenApiRouteRegistry): OpenApiDocument {
  const paths = routes.toPaths()
  return { ...doc, paths: { ...doc.paths, ...paths } }
}

function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map(item => {
        const rendered = toYaml(item, indent + 1)
        if (rendered.includes('\n')) {
          return `${pad}-\n${rendered.replace(/^/gm, '  ')}`
        }
        return `${pad}- ${rendered}`
      })
      .join('\n')
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return entries
      .map(([k, v]) => {
        const rendered = toYaml(v, indent + 1)
        if (typeof v === 'object' && v !== null && (Array.isArray(v) ? v.length > 0 : Object.keys(v).length > 0)) {
          return `${pad}${k}:\n${rendered}`
        }
        return `${pad}${k}: ${rendered}`
      })
      .join('\n')
  }
  return String(value)
}

const SWAGGER_UI_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Meridian API — Swagger UI</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css">
  <style>body{margin:0;background:#fafaf7}</style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/v1/docs/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        filter: true,
        displayRequestDuration: true,
        persistAuthorization: true,
        tryItOutEnabled: true,
        docExpansion: 'list',
        defaultModelsExpandDepth: -1
      });
    };
  </script>
</body>
</html>`

const REDOC_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Meridian API — ReDoc</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fafaf7}</style>
</head>
<body>
  <redoc spec-url="/v1/docs/openapi.json"></redoc>
  <script src="https://cdn.jsdelivr.net/npm/redoc@2.1.5/bundles/redoc.standalone.js"></script>
</body>
</html>`

void createBaseOpenApiBuilder
void isDomainError
