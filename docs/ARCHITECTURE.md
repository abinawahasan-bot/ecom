# Architecture — ECOM

> Status: Living document. Updated at the close of every phase via ADR.

## 1. High-Level

```
            ┌─────────────────────────────────────────────────────────────┐
            │                         Clients                            │
            │   Storefront (Next.js 14 RSC)   Admin (Next.js 14 RSC)     │
            │   Mobile Web (responsive)      Native (future)             │
            └───────────────┬─────────────────────────┬───────────────────┘
                            │ HTTPS / RSC + tRPC      │ HTTPS / REST
                            ▼                         ▼
            ┌─────────────────────────────────────────────────────────────┐
            │                  Edge (Vercel / Cloudflare)                 │
            │   • CDN + Image Optimization  • Bot mitigation              │
            │   • A/B variant assignment     • Locale routing             │
            │   • Rate limiting              • WAF rules                  │
            └───────────────┬─────────────────────────────────────────────┘
                            ▼
            ┌─────────────────────────────────────────────────────────────┐
            │                API Layer (NestJS — Node 20 LTS)              │
            │  REST  (/v1/*)   •  GraphQL  (/graphql)   •  Webhooks       │
            │  ┌──────────┬──────────┬──────────┬──────────┬──────────┐    │
            │  │ Catalog  │ Pricing  │  Cart    │  Order   │ Payment  │   │
            │  │ Search   │  Tax     │ Checkout │   OMS    │ Webhook  │   │
            │  │ Customer │ Account  │ Promos   │  Ship    │ Content  │   │
            │  └──────────┴──────────┴──────────┴──────────┴──────────┘    │
            └───────────────┬─────────────────────────────┬───────────────┘
                            ▼                             ▼
            ┌────────────────────────────┐  ┌────────────────────────────┐
            │   PostgreSQL 16 (primary)  │  │   Read Replicas (region)   │
            │   Drizzle ORM + Migrations │  │   Connection pooler (PgB)  │
            └────────────────────────────┘  └────────────────────────────┘
                            │
            ┌───────────────┼───────────────┬────────────────┐
            ▼               ▼               ▼                ▼
       ┌─────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
       │  Redis  │    │Meilisearch│    │  S3/MinIO │    │  Kafka   │
       │ cache,  │    │  product  │    │  media,   │    │  domain  │
       │ session,│    │  search   │    │  exports  │    │  events  │
       │ locks   │    │           │    │           │    │          │
       └─────────┘    └──────────┘    └──────────┘    └──────────┘
```

## 2. Stack

| Concern              | Choice                                          | Rationale                                                                 |
| -------------------- | ----------------------------------------------- | ------------------------------------------------------------------------- |
| Language             | TypeScript 5.5+ strict                          | Single language end-to-end; eliminates context-switching cost            |
| Storefront           | Next.js 14 App Router + RSC                     | RSC for performance, native i18n routing, edge-ready                     |
| Admin                | Next.js 14 App Router + RSC                     | Same primitives, role-gated routes                                        |
| API                  | NestJS 10 (Node 20 LTS)                         | Opinionated DI, mature module system, great for domain-heavy code         |
| ORM                  | Drizzle ORM                                     | SQL-first, type-safe, performant, zero runtime overhead                  |
| Database             | PostgreSQL 16                                   | Rock-solid, JSONB, partial indexes, FTS fallback                          |
| Cache / locks        | Redis 7                                         | Mature, sub-ms, well-known                                                |
| Search               | Meilisearch 1.8                                 | Fast, typo-tolerant, low ops cost; ES path reserved for advanced needs   |
| Object storage       | S3 (prod) / MinIO (dev)                         | Standard                                                                 |
| Message bus          | Kafka (prod) / Redis Streams (dev)              | Decouples write side from downstream projections                          |
| Auth                 | Ory Kratos (prod) / Custom session (dev)        | OIDC, MFA, account recovery; we own customer login UX on top             |
| Payments             | Stripe, PayPal, Midtrans, Adyen                 | Multi-region coverage, mature SDKs                                        |
| Shipping             | EasyPost, ShipEngine, regional direct           | Aggregator strategy reduces per-carrier integration                      |
| Tax                  | TaxJar + custom rules                           | US/EU VAT, JP consumption tax, ID PPN                                    |
| Email                | Resend / SES                                    | Deliverability + bounce handling                                          |
| Observability        | OpenTelemetry → Grafana Tempo + Loki + Mimir    | OSS stack, vendor-portable                                                |
| CI                   | GitHub Actions                                  | Native to repo                                                           |
| Containers           | Docker                                          | Industry standard                                                         |
| Orchestration        | Kubernetes (EKS/GKE)                            | Production target                                                        |
| IaC                  | Terraform                                       | Multi-cloud ready                                                        |

## 3. Domain Boundaries (Bounded Contexts)

```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Catalog    │  │  Pricing     │  │   Inventory  │  │   Search     │
│  (read-mostly│  │ (deterministic│  │ (source of   │  │ (projection) │
│   PIM)       │  │   engine)    │  │   truth)     │  │              │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
       │                 │                 │                 │
       └─────────┬───────┴────────┬────────┴────────┬────────┘
                 │                │                 │
                 ▼                ▼                 ▼
            ┌──────────────────────────────────────────────┐
            │            Cart & Checkout (saga)            │
            └──────────────────────────────────────────────┘
                                 │
                                 ▼
            ┌──────────────────────────────────────────────┐
            │                 Order (write model)          │
            └──────────────────────────────────────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
        ┌──────────┐       ┌──────────┐       ┌──────────┐
        │ Payment  │       │ Shipping │       │  Tax     │
        └──────────┘       └──────────┘       └──────────┘
```

Each context has its own NestJS module, its own folder under `apps/api/src/modules/`, and communicates via:
- **Synchronous** — typed service interfaces (no other module imports internal types)
- **Asynchronous** — domain events on Kafka (e.g. `OrderPlaced`, `PaymentCaptured`, `InventoryReserved`)

## 4. Data Model (Phase 1 — foundations only)

Phase 1 ships the schema for: `customer`, `address`, `product`, `product_variant`, `product_option`, `product_media`, `category`, `collection`, `inventory_item`, `inventory_level`, `price_list`, `price_list_item`, `currency`, `country`, `locale`, `tax_rate`, `cart`, `cart_item`, `order`, `order_line`, `order_event`, `payment`, `payment_attempt`, `shipment`, `shipment_item`, `fulfillment`, `return_request`, `return_item`, `promotion`, `coupon`, `gift_card`, `webhook_event`, `audit_log`, `idempotency_key`, `session`, `consent`, `event_outbox`.

Migrations are managed by `drizzle-kit` and live in `packages/db/migrations/`.

## 5. Internationalization

- Default locale: `en-US`. Supported at launch: `en-US`, `en-GB`, `id-ID`, `ja-JP`, `zh-CN`, `zh-TW`, `de-DE`, `fr-FR`, `es-ES`, `it-IT`.
- Locale resolution order: URL path > cookie > `Accept-Language` header > default.
- Currencies: USD, EUR, GBP, JPY, IDR, CNY, SGD, AUD.
- Pricing: stored in `minor units` (e.g. cents) per currency. Always integer math.
- Display: locale-aware formatters in `packages/i18n/`.
- RTL-ready: tokens include logical properties (`margin-inline-start`, etc.).

## 6. Security Posture

- **Transport** — TLS 1.3 only, HSTS preload, OCSP stapling.
- **Headers** — CSP with nonce-based scripts, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy locked down.
- **Auth** — HttpOnly+Secure+SameSite=Lax session cookies; rotating refresh tokens; short access TTL.
- **PII** — Column-level encryption for sensitive fields at rest; row-level access policies in PG.
- **Secrets** — never in repo; loaded via env at runtime; rotated quarterly.
- **WAF** — Cloudflare WAF managed rules + custom rules for `/api/*` and `/admin/*`.
- **Abuse** — Rate limit per IP+route+user; CAPTCHA on auth & checkout.
- **Audit** — Every write to PII tables emits an `audit_log` row.

## 7. Performance Strategy

- **Edge caching** — `Cache-Control: public, s-maxage=60, stale-while-revalidate=600` for PLPs and PDPs.
- **RSC + streaming** — Above-the-fold rendered server-side; below-the-fold streams.
- **Image pipeline** — `next/image` with AVIF/WebP, responsive `srcset`, LQIP blur placeholders.
- **JS budget** — ≤ 90 KB gzipped on PLP; ≤ 110 KB gzipped on PDP.
- **DB** — Composite indexes per query, partial indexes for hot reads, `EXPLAIN` in CI.
- **Search** — Async indexing via outbox; never block the write path.
- **Long tasks** — None > 50ms in the main thread on any route.

## 8. Observability

- **Logs** — pino → Loki. JSON, no PII, request-scoped `traceId`.
- **Traces** — OpenTelemetry → Tempo. W3C trace context propagation.
- **Metrics** — RED metrics per service, business metrics (cart→checkout→order conversion).
- **RUM** — Web Vitals + custom events → Grafana Cloud or self-hosted.
- **SLOs** — Defined per service; error budget tracked; alerts on burn rate.

## 9. Release & Deploy

- Trunk-based development, short-lived feature branches.
- PR checks: typecheck, lint, unit tests, build size budget, Lighthouse CI on PDP/PLP.
- Preview environments per PR (Vercel for storefront, ephemeral K8s namespace for API).
- Production: progressive delivery via Argo Rollouts (canary 5% → 25% → 100% over 30 min).
- Database migrations: backwards-compatible, multi-phase (expand → backfill → contract), zero-downtime.

## 10. Anti-Goals

- We are **not** building a generic CMS. Editorial lives in a headless CMS (Payload) we plug in.
- We are **not** building a marketplace. Multi-vendor is out of scope.
- We are **not** building a POS. Retail integrations are via future OMS extension.
- We are **not** building a marketing automation platform. We integrate (Klaviyo/Braze) when needed.
