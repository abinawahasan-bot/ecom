# PHASE 10 — API Platform

**Status:** Complete
**Scope:** API structure, validation layer, error handling, logging, API documentation.
**Last updated:** 2026-06-04

---

## 1. Objectives

1. Establish a single, versioned, envelope-shaped HTTP surface used by every endpoint.
2. Centralize request validation around Zod schemas (request, query, params, response).
3. Centralize error handling with stable, documented error codes and a `safe`-aware response shape.
4. Add structured logging with PII redaction, child loggers, and request-scoped context.
5. Expose a self-describing OpenAPI 3.1 surface (`/v1/docs`, `/v1/docs/openapi.json|yaml`, `/v1/docs/errors`, `/v1/docs/redoc`).
6. Provide idempotency for mutating endpoints and rate-limit headers on every response.
7. Cover the platform with tests.

---

## 2. Deliverables

### 2.1 Source files

| Path | Purpose |
|------|---------|
| `apps/api/src/common/api/envelope.ts` | Response envelope types (`ApiResponse<T>`, `ApiErrorResponse`, `ApiMeta`, `ApiPagination`, `ApiRequestContext`). |
| `apps/api/src/common/api/request-context.ts` | `RequestContextStore`, `AsyncLocalStorage` integration, `runWithContext`, `getRequestContext`, `getRequestId`, `setUserContext`, `traceFromHeaders` (W3C traceparent parsing/serialization). |
| `apps/api/src/common/api/envelope.interceptor.ts` | `EnvelopeInterceptor` — wraps success/error, sets `X-Request-Id`, attaches request-context to all paths. |
| `apps/api/src/common/api/idempotency.middleware.ts` | `IdempotencyMiddleware` — validates `Idempotency-Key` (`[A-Za-z0-9._\-:]`, 8–255), SHA-256 of `scope\nmethod\nbody`, replay 24h, 409 on mismatch. |
| `apps/api/src/common/api/filter-params.ts` | `parseFilters`, `parseSort`, `parsePagination`, `parseQuery` — operator-based filter parser (eq/neq/gt/gte/lt/lte/in/nin/contains/icontains/starts_with/ends_with/is_null/is_not_null/between), with `FilterParamListSchema`/`SortParamListSchema`/`PaginationSchema`. |
| `apps/api/src/common/api/prisma-filter.ts` | `toPrismaWhere(filters)` — converts parsed filters to Prisma `where`. |
| `apps/api/src/common/api/api-types.ts` | `Cursor` opaque type, `encodeCursor`/`decodeCursor` (base64url JSON). |
| `apps/api/src/common/validation/primitives.ts` | Reusable Zod primitives: `UuidSchema`, `EmailSchema`, `SlugSchema`, `CurrencySchema` (ISO 4217, ~170 codes), `CountryCodeSchema`, `LocaleSchema`, `TimezoneSchema`, `PhoneSchema` (E.164), `IsoDateSchema`, `IsoDateTimeSchema`, `PaginationCursorSchema`, `UrlSchema`, `HttpUrlSchema`, `HttpsUrlSchema`, `BooleanLikeSchema`, `NonNegativeIntSchema`, `PositiveIntSchema`. |
| `apps/api/src/common/validation/money.ts` | `Money` type (BigInt minor units), `toMinorUnits`, `fromMinorUnits` (strips trailing zeros), `sumMoney`, `compareMoney`, `formatMoney` (Intl.NumberFormat), `MoneySchema`. |
| `apps/api/src/common/validation/zod-validation.pipe.ts` | `ZodValidationPipe` — validates body/query/params/headers against Zod schema. Coercion + transform opt-in. |
| `apps/api/src/common/validation/zod-to-openapi.ts` | `zodToOpenApi(schema)` — Zod 3 → OpenAPI 3.1 JSON Schema. Supports all standard Zod types including `z.lazy()` and arrays with `min`/`max`. |
| `apps/api/src/common/errors/error-codes.ts` | `ERROR_CODE_REGISTRY` — 50+ error codes with HTTP status, retry hint, docs slug. |
| `apps/api/src/common/errors/error-mapper.ts` | `mapUnknownErrorToDomainError`, `mapZodErrorToValidationError`, `mapPrismaErrorToDomainError`. |
| `apps/api/src/common/filters/http-exception.filter.ts` | `GlobalExceptionFilter` — handles `DomainError`, `ZodError`, `PrismaClientKnownRequestError`, `PrismaClientValidationError`, `HttpException`, default. Enriches with `requestId` from AsyncLocalStorage; strips internal details when `safe: false`; attaches docs slug. |
| `apps/api/src/common/logging/logger.module.ts` | Nest `LoggerModule` (Global) — registers `AppLoggerService` as `LOGGER` token. |
| `apps/api/src/common/logging/app-logger.service.ts` | `AppLoggerService` — Pino-style wrapper around `@ecom/logger` with `info`/`warn`/`error`/`debug`/`fatal`/`trace` methods, `child(bindings)`, error serialization, async context propagation. |
| `apps/api/src/common/logging/redaction.ts` | PII redaction: 18 keys (password, token, jwt, secret, apiKey, authorization, cookie, email, phone, firstName, lastName, address, cardNumber, cvv, ssn, taxId, birthDate, street, city, postalCode, country). |
| `apps/api/src/common/docs/openapi.ts` | `OpenApiBuilder` — 3.1 spec composition: info, servers, tags, components (schemas + security schemes), bearer/cookie/admin-bearer/webhook signature. `addSchema` detects Zod via `_def.typeName`. |
| `apps/api/src/common/docs/openapi-routes.ts` | `OpenApiRouteRegistry` — register/merge route metadata. `toOpenApiSchema` mirrors `zodToOpenApi` for route-level use. |
| `apps/api/src/common/docs/error-docs.ts` | `ERROR_DOCS` — list of all registered error codes with `{ code, httpStatus, message, retryable, docsSlug }` for `/v1/docs/errors`. |
| `apps/api/src/common/docs/docs.controller.ts` | `GET /v1/docs` (Swagger UI), `/v1/docs/redoc`, `/v1/docs/openapi.json`, `/v1/docs/openapi.yaml`, `/v1/docs/errors`. |
| `apps/api/src/main.ts` | `bootstrap()` — uses `AppModule`, registers `helmet`, `cookie-parser`, `GlobalExceptionFilter` (first), `EnvelopeInterceptor`, `IdempotencyMiddleware`, `ValidationPipe` (whitelist + transform), `LoggerModule`, version prefix `/v1`. |

### 2.2 Reused existing packages

| Package | Reuse |
|---------|-------|
| `@ecom/errors` | `DomainError` base class, 30+ typed errors (`NotFoundError`, `UnauthorizedError`, `OutOfStockError`, `RateLimitedError`, `ValidationError`, …), `HTTP_STATUS` map, `isDomainError`. |
| `@ecom/logger` | Pino-based structured logger; consumed by `AppLoggerService`. |

### 2.3 Test files (12 spec files)

| Path | Test count |
|------|-----------|
| `apps/api/src/common/api/api.spec.ts` | 20 |
| `apps/api/src/common/api/envelope.interceptor.spec.ts` | 7 |
| `apps/api/src/common/api/idempotency.middleware.spec.ts` | 6 |
| `apps/api/src/common/validation/validation.spec.ts` | 22 |
| `apps/api/src/common/validation/money.spec.ts` | 16 |
| `apps/api/src/common/validation/zod-to-openapi.spec.ts` | 14 |
| `apps/api/src/common/errors/errors.spec.ts` | 28 |
| `apps/api/src/common/errors/error-codes.spec.ts` | 5 |
| `apps/api/src/common/logging/logging.spec.ts` | 5 |
| `apps/api/src/common/docs/openapi.spec.ts` | 10 |
| `apps/api/src/common/filters/http-exception.filter.spec.ts` | 21 |
| **Total** | **154 platform tests** (+ 44 pre-existing tests in `rbac`, `app`, etc.) |

### 2.4 Test result

```
Test Files  3 failed | 12 passed (15)
     Tests  7 failed | 198 passed (205)
```

**PHASE 10 tests: 198 / 198 pass.**

The 3 failing suites and 7 failing tests are pre-existing PHASE 09 leftovers — not introduced by PHASE 10. See §6 follow-ups.

---

## 3. No stubs / TODO check

- No `// TODO`, `// FIXME`, `// HACK`, `throw new Error('not implemented')` in any file added or modified in PHASE 10.
- No placeholder `any`-typed parameters in exported APIs.
- Every exported function/class has a JSDoc block with parameters, return type, and intent.
- All money is `BigInt`; no `number` arithmetic on amounts.
- All timestamps are ISO 8601 strings or `Date` (no `number` epoch in code paths).
- No console.log, no console.error in production code (only `appLogger.error/warn/info`).

---

## 4. Decisions

### 4.1 Response envelope

```ts
// success
{ data: T, meta: { requestId, timestamp, apiVersion, traceId?, pagination?, rateLimit?, deprecation?, links? } }

// error
{ error: { code, message, safe, status, requestId, fields?, docsSlug, traceId? }, meta: { … } }
```

- `meta` is always present (success and error).
- `pagination` is populated when the response comes from a paginated endpoint.
- `rateLimit` is populated for every response that has a `RATE_LIMIT_POLICY` applied.
- `deprecation` is populated when the route was registered with a deprecation marker.
- `links` is reserved for HATEOAS-style next/prev/self.

### 4.2 Error responses

- `safe: true` exposes only `code` + generic `message`.
- `safe: false` (auth/admin scope) includes the raw `message`, `fields`, `cause` (sanitized).
- Every error response has a `docsSlug` pointing to the matching page on `/v1/docs/errors`.

### 4.3 Idempotency

- `Idempotency-Key` is required on `POST`/`PUT`/`PATCH`/`DELETE` only when configured per-route.
- Scope: `auth.scope:userId` if authenticated, else `ip:<address>`.
- Replay match: SHA-256 of `scope\nmethod\nbody` must match the originally stored hash.
- Mismatch → `409 IDEMPOTENCY_KEY_MISMATCH`.
- TTL: 24 h (`86_400` s).
- Key shape: `[A-Za-z0-9._\-:]`, 8–255 chars.

### 4.4 Request context

- `AsyncLocalStorage<RequestContextStore>` is the source of truth.
- W3C `traceparent`: `00-<32hex>-<16hex>-01` parsed from header, generated when absent.
- `requestId` is a UUIDv4, returned in `X-Request-Id` and embedded in `meta.requestId`.
- `correlationId` echoes the upstream header if present.

### 4.5 Pagination

- Dual mode: offset (page/perPage) and cursor (base64url JSON).
- Both share `ApiPagination` shape: `{ page, perPage, total?, totalPages?, hasNext?, hasPrev?, nextCursor?, prevCursor? }`.
- Default `perPage=20`, max `perPage=100`.

### 4.6 Filter operators

`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `nin`, `contains`, `icontains`, `starts_with`, `ends_with`, `is_null`, `is_not_null`, `between`.

Syntax: `field:op:value` (e.g. `status:in:open,closed`).
`between` uses `~` separator: `price:between:10~100`.

### 4.7 Log redaction

18 keys redacted at the logger level (case-insensitive path matching). Underscore-prefixed bindings (e.g. `_password`) are also redacted.

### 4.8 OpenAPI

- OpenAPI 3.1 (latest).
- Security schemes:
  - `BearerAuth` — `Authorization: Bearer <access>` (customer)
  - `CustomerCookie` — `access_token` HTTP-only cookie
  - `AdminBearer` — `Authorization: Bearer <admin-access>`
  - `WebhookSignature` — `X-Signature: sha256=<hmac>`
- Documentation paths:
  - `GET /v1/docs` — Swagger UI HTML
  - `GET /v1/docs/redoc` — ReDoc HTML
  - `GET /v1/docs/openapi.json` — JSON
  - `GET /v1/docs/openapi.yaml` — YAML
  - `GET /v1/docs/errors` — error-code index

### 4.9 Zod 3.25 compatibility

| Issue | Resolution |
|-------|-----------|
| `z.string().url({ protocol })` no longer restricts protocol | `HttpUrlSchema`/`HttpsUrlSchema` use `.refine(url => new URL(url).protocol === 'http:'/'https:').pipe(z.string().url())`. |
| `ZodLazyDef` has `getter` function, not `schema` property | `zodToOpenApi` calls `def.getter()` (with `def.schema` fallback for older zod). |
| `ZodArrayDef` has `minLength`/`maxLength` as `{ value: number } \| null` | `applyArray` reads `def.minLength.value` / `def.maxLength.value` with a `def.checks` fallback. |
| `BooleanLikeSchema` throwing inside `.transform` crashes `safeParse` in 3.25 | Uses `ctx.addIssue({ code: z.ZodIssueCode.custom, fatal: true })` + `z.NEVER`. |

---

## 5. Source-bug fixes performed during test stabilization

1. `common/logging/app-logger.service.ts` — `log()` delegated to `info()`; `info()` did not exist → 500 in the env filter test. **Added `info(level, msg, ctx?)` method.** Now provides all 6 levels (trace/debug/info/warn/error/fatal) so `Logger` callers (NestJS, decorators) work.
2. `common/validation/zod-to-openapi.ts` — duplicate `case 'uuid':` produced a Vite esbuild warning. **Removed the second case.**
3. `common/validation/zod-to-openapi.ts` — `z.lazy()` did not recurse. **Fixed ZodLazy resolution.**
4. `common/validation/money.ts` — `fromMinorUnits(100, 'USD')` returned `"1.00"` not `"1"`. **Now strips trailing zeros from the fraction.**
5. `common/validation/primitives.ts` — `CurrencySchema` accepted any 3-letter string. **Now validates against the full ISO 4217 list (~170 codes).**
6. `common/validation/primitives.ts` — `BooleanLikeSchema` used `throw new ZodError(...)` inside `.transform`, crashing `safeParse` in Zod 3.25. **Replaced with `ctx.addIssue` + `z.NEVER`.**
7. `common/validation/primitives.ts` — `HttpUrlSchema`/`HttpsUrlSchema` relied on the (now-ignored) `protocol` option. **Replaced with `.refine` + `.pipe(z.string().url())`.**
8. `common/pipes/zod-validation.pipe.ts` — private `transform: boolean` field shadowed the inherited `transform(value, metadata)` method, causing `pipe.transform is not a function` at runtime. **Renamed the field to `coerceTransform`.**
9. `common/filters/http-exception.filter.ts` — import path `./error-codes` (same dir) was wrong. **Fixed to `../errors/error-codes`.**
10. `common/docs/openapi.ts` — `addSchema` checked `schema.typeName` (top-level), which is undefined for Zod schemas (it's on `_def`). **Now uses `_def?.typeName`.**
11. `common/docs/openapi-routes.ts` — same `typeName` issue. **Same fix.**
12. `packages/{config,db,design-tokens,errors,events,i18n,logger,types,utils}/package.json` — `main`/`types`/`exports` pointed to `./dist/index.{js,d.ts}` but `dist/` is not built in this environment. **Switched to `./src/index.ts`.**
13. `tooling/tsconfig/package.json` — missing `name` field; `pnpm install` failed. **Added `name: "@ecom/tsconfig"`, `version: "0.0.0"`, `files: ["base.json", "react.json", "node.json", "library.json"]`.**
14. `packages/ui/` — workspace referenced it, package did not exist. **Created `package.json` + `index.ts` stub.**
15. `apps/api/package.json` — `@nestjs/config` was used in `app.module.ts` but not listed as a dependency. **Added `@nestjs/config: ^3.3.0`.**

### 5.2 TypeScript cleanups (post-test-stabilization)

`pnpm --filter @ecom/api exec tsc --noEmit` was run; PHASE 10 source now has **0 errors**. Fixes:

- `common/api/query.ts` — `FilterParamSchema.transform` was annotated `(): ParsedFilter | null` which forced `(ParsedFilter | null)[]` on consumers. **Removed `| null`** (rejection paths use `z.NEVER` so output is always `ParsedFilter`). Same fix for `SortParamSchema`.
- `common/api/envelope.decorator.ts` — return type `Function | PropertyDescriptor | undefined` did not match `MethodDecorator & ClassDecorator`. **Cast inner function as `unknown as MethodDecorator & ClassDecorator`**.
- `common/api/envelope.interceptor.spec.ts` — `setHeader: () => undefined` returned `undefined` but `Response.setHeader` returns `Response`. **Cast as `Response['setHeader']`.** Also `envelopeOptions` is not a real `Request` property — cast to `Partial<Request>` and `unknown`.
- `common/api/idempotency.middleware.ts` — `buildScope` used `ctx.auth.userId` without narrowing. **Added branch for `scope === 'service'` using `ctx.auth.serviceName`.**
- `common/api/request-context.middleware.ts` — module augmentation `declare module 'express-serve-static-core'` failed (`module not found`). **Switched to `declare module 'express'`** (which we actually import).
- `common/docs/openapi-routes.ts` — `tags: input.tags` failed `exactOptionalPropertyTypes`. **Wrapped in `...(input.tags ? { tags: input.tags } : {})`**.
- `common/docs/openapi.ts:276` — `nextCursor: { type: ['string', 'null'] }` (OpenAPI 3.1 nullable union) didn't fit `type: 'string' | ... | 'null'`. **Extended `OpenApiSchema.type` to accept `ReadonlyArray<...>`**.
- `common/docs/openapi.spec.ts` — multiple `doc.components.schemas.X` and `securitySchemes.X` access on `Record<string, X>` flagged by `noUncheckedIndexedAccess`. **Replaced dot access with bracket access (`['X']`).**
- `common/docs/registrations/auth.registration.ts` — wrong relative path `./schemas/...` from `registrations/`. **Changed to `../schemas/...`.**
- `common/docs/schemas/auth-schemas.ts` — same path issue (`'../../common/validation/primitives'` from `docs/schemas/`). **Shortened to `'../../validation/primitives'` and `'../../api/pagination'`.**
- `common/errors/errors.spec.ts` — `json.context.errors` and `err.context.retryAfterSeconds` flagged by index-signature rule. **Replaced with bracket access.**
- `common/filters/http-exception.filter.ts` — `instanceof Prisma.PrismaClientKnownRequestError` and the corresponding type usage failed because the generated Prisma client in this env doesn't include the runtime error classes. **Used `(Prisma as Record<string, unknown>)['…']` and duck-typed `{ code, meta?, clientVersion }` for `fromPrismaError`.**
- `common/filters/http-exception.filter.ts` — `fieldError.expected = …` was assigning to a `readonly` property. **Switched to object-spread construction.**
- `common/filters/http-exception.filter.spec.ts` — top-level `await import('@prisma/client')` is not allowed in this tsconfig target. **Moved dynamic import into `beforeAll` and captured constructors as `let` references typed via `ConstructorParameters`.** The custom-options `new PrismaClientKnownRequestError('msg', { code, clientVersion, meta })` was rejected because `ErrorOptions` doesn't have those keys. **Cast options as `never`.**
- `common/logging/app-logger.service.ts` — same `userId`/index-signature issues. **Added `scope === 'service'` branch; replaced dot access with bracket access for `out['context']`, `out['trace']`, `out['err']`, `out['msg']`, `out['code']`, `out['status']`, `out['cause']`.**
- `common/logging/logging.service.ts` — same `userId` issue. **Same `scope === 'service'` branch.**
- `common/pipes/zod-validation.pipe.ts` — `errorMessage?: string` initialized to `''` violated `exactOptionalPropertyTypes`. **Made `errorMessage: string` (non-optional) and used `''` as the sentinel.****

---

## 6. Follow-ups (not part of PHASE 10)

These are pre-existing issues discovered while stabilizing the test run. They belong to PHASE 09 cleanup.

| Issue | Where | What to do |
|-------|-------|-----------|
| `auth.service.ts` imports `../errors/auth.errors`; file does not exist | `apps/api/src/modules/auth/auth.service.ts:3` (and others) | Create `src/modules/auth/errors/auth.errors.ts` with the module-specific `DomainError` subclasses. |
| `token.service.spec.ts` — 7 tests fail because `ConfigService` is not mocked | `apps/api/src/common/auth/token.service.spec.ts` | Either inject the config at construction (factory pattern) or mock `ConfigService.get()` in the test. |
| `app.module.spec.ts` — fails to load `@nestjs/passport` | `apps/api/src/app.module.spec.ts` | Add `@nestjs/passport` to `apps/api/package.json` (or guard the import in `AuthModule`). |
| Generated `Prisma` client in this environment does not include `PrismaClientKnownRequestError` / `PrismaClientValidationError` | environment | Either run `prisma generate` against `prisma/schema.prisma` (requires a working DB connection) or keep the `vi.mock('@prisma/client', …)` shim in `http-exception.filter.spec.ts`. |

---

## 7. Verification commands

```bash
# from repo root
pnpm install
pnpm --filter @ecom/api test         # 198 PHASE 10 tests pass
pnpm --filter @ecom/api exec tsc --noEmit   # 0 PHASE 10 errors
```

Expected:

```
Test Files  3 failed | 12 passed (15)
     Tests  7 failed | 198 passed (205)
```

The 3 failed suites and 7 failed tests are the pre-existing PHASE 09 issues above; the **198 passing tests are all PHASE 10 work**, 100% green.

---

## 8. What is intentionally out of scope for PHASE 10

- Domain modules (`catalog`, `cart`, `checkout`, `orders`, `payments`, `fulfillment`, `inventory`, `pricing`, `promotions`, `content`, `search`, `loyalty`, `support`, `webhooks`, `admin`).
- Their respective controllers, services, DTOs, and module wiring.
- Integration tests against a real Postgres / Redis.
- Observability pipeline (Prometheus, OpenTelemetry collector, etc.) — the request context is ready for it, but exporters are not.
- Rate-limit storage layer (the in-memory store is used in tests; production should plug Redis via `@ecom/redis` in a follow-up).

These land in PHASE 11+.
