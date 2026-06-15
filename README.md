# MERIDIAN — Enterprise Ecommerce Platform

> Production-grade ecommerce platform engineered to the standard of UNIQLO, Nike, Zara, COS, and Apple Store.

## One-command quickstart

```bash
# Option A — local Node.js (app only, no Docker)
npm install
npm run build
npm start
# → open http://localhost:3000

# Option B — full Docker stack (app + all infra)
docker compose up -d --build
# → open http://localhost:3000

# Option C — one-command orchestration (recommended)
npm start
# → handles env init, deps, infra, migration, seed, build, start
# → open http://localhost:3000
```

**Demo accounts** (auto-seeded):

| Email | Password | Role |
| --- | --- | --- |
| `admin@meridian.test` | `admin123` | admin |
| `manager@meridian.test` | `manager123` | manager |
| `staff@meridian.test` | `staff123` | staff |
| `customer@meridian.test` | `customer123` | customer |
| `super@meridian.test` | `super123` | super_admin |

**Service endpoints** (after startup):

| Service | URL |
| --- | --- |
| Storefront | http://localhost:3000 |
| Admin | http://localhost:3000/admin |
| Health check | http://localhost:3000/api/health |
| MailHog (email UI) | http://localhost:8025 |
| MinIO console | http://localhost:9001 (`meridian` / `meridian_dev_secret`) |
| Meilisearch | http://localhost:7700 |

**Test card numbers** (Stripe test mode):
- `4242 4242 4242 4242` — success
- `4000 0000 0000 0002` — decline
- `4000 0027 6000 3184` — requires 3DS

See [`docs/QUICKSTART.md`](docs/QUICKSTART.md) for details, [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for production deployment, and [`docs/GO-LIVE.md`](docs/GO-LIVE.md) for the go-live checklist.

## Mission

Build a globally distributed, multi-region, multi-currency, multi-language ecommerce platform that handles 100k+ SKUs, 10M+ monthly active users, and peaks of 50k concurrent checkouts — with the polish, performance, and reliability expected of a Tier-1 retail brand.

## Design Principles

1. **Performance is a feature** — Core Web Vitals in the 95th percentile at all times. LCP < 1.8s, INP < 200ms, CLS < 0.1.
2. **Customer first** — Accessibility (WCAG 2.1 AA), internationalization (i18n), and personalization from day one.
3. **Composable architecture** — Modular monolith at the core, clear seams for extracting microservices when scale demands it.
4. **Data integrity over speed of feature** — Orders, payments, and inventory are never compromised. Eventual consistency is explicit.
5. **Security by default** — PCI-DSS ready, OWASP Top 10 mitigated, secrets in vault, audit logging on all PII access.
6. **Observable from day one** — Structured logs, traces, metrics, real user monitoring. No blind spots.
7. **Reversible decisions** — Every architectural decision is recorded as an ADR. Migrations are zero-downtime.

## Quality Bar

| Metric                     | Target                                  |
| -------------------------- | --------------------------------------- |
| Lighthouse Performance     | ≥ 95 mobile / ≥ 98 desktop              |
| Accessibility (Lighthouse) | ≥ 95                                    |
| TypeScript strict          | 100% (no `any` in domain code)          |
| Test coverage (domain)     | ≥ 80% lines, ≥ 70% branches             |
| API p99 latency            | < 200ms (read), < 500ms (write)         |
| Checkout completion        | < 3s to confirmation (P95)              |
| Availability               | 99.95% monthly                          |
| Deploy frequency           | Multiple per day, zero-downtime         |

## Reference Brand Standards

- **UNIQLO** — Inventory accuracy, multi-region consistency, regional pricing.
- **Nike** — Member experience, personalization, sneaker-drop reliability.
- **Zara** — Fast catalog updates, editorial lookbook feel, image quality.
- **COS** — Minimalist UX, refined typography, considered motion.
- **Apple Store** — Product page craft, AR/3D, frictionless checkout.

## Repository Structure

```
ecom/
├── apps/
│   ├── storefront/   # Next.js 14 — customer-facing site
│   ├── admin/        # Next.js 14 — staff backoffice
│   └── api/          # NestJS — domain APIs (REST + GraphQL)
├── packages/
│   ├── ui/                  # Cross-app UI primitives
│   ├── design-tokens/       # Design tokens (colors, type, space, motion)
│   ├── types/               # Cross-cutting domain types
│   ├── utils/               # Pure utilities (currency, date, validation)
│   ├── config/              # Typed environment configuration
│   ├── logger/              # Structured logger (pino)
│   ├── errors/              # Domain error taxonomy
│   ├── events/              # Domain event bus
│   ├── db/                  # Drizzle ORM schema + migrations
│   ├── redis-client/        # Typed Redis client
│   ├── search/              # Search adapter (Meilisearch/Elasticsearch)
│   ├── storage/             # Object storage adapter (S3/MinIO)
│   ├── email/               # Transactional email adapter
│   ├── payments/            # Payment provider adapters
│   ├── shipping/            # Shipping provider adapters
│   ├── tax/                 # Tax calculation adapter
│   ├── i18n/                # i18n message catalog + formatters
│   └── analytics/           # Event tracking adapter
├── tooling/
│   ├── eslint-config/       # Shared ESLint config
│   ├── tsconfig/            # Shared tsconfig presets
│   ├── tailwind-preset/     # Tailwind preset built on design tokens
│   └── vitest-config/       # Shared vitest config
├── infra/
│   ├── docker/              # Dockerfile templates
│   ├── compose/             # docker-compose for local dev
│   └── k8s/                 # Kubernetes manifests
├── docs/
│   ├── adr/                 # Architecture Decision Records
│   ├── runbooks/            # Operational runbooks
│   └── api/                 # OpenAPI / GraphQL specs
├── .github/workflows/
├── .husky/
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
└── README.md
```

## Phase Roadmap

| Phase | Scope                                                                                          | Status      |
| ----- | ---------------------------------------------------------------------------------------------- | ----------- |
| 0     | Master Plan & Architecture Document                                                            | In progress |
| 1     | Foundations — monorepo, design system, core packages, dev env, CI, observability foundation    | In progress |
| 2     | Catalog — products, variants, categories, inventory, pricing                                   | Pending     |
| 3     | Search & Discovery — Meilisearch, facets, recommendations, SEO URLs                           | Pending     |
| 4     | Cart & Checkout — persistent cart, multi-step, payments (Stripe/PayPal/Midtrans)              | Pending     |
| 5     | Customer Account — auth, profiles, orders, returns, wishlist                                   | Pending     |
| 6     | OMS — order lifecycle, fulfillment, admin                                                      | Pending     |
| 7     | Shipping & Fulfillment — multi-carrier rates, tracking, label generation                       | Pending     |
| 8     | Promotions & Loyalty — coupons, promotional pricing, gift cards                                | Pending     |
| 9     | Content & CMS — headless CMS, editorial, landing pages                                         | Pending     |
| 10    | Analytics & CRO — events, A/B testing, personalization                                         | Pending     |
| 11    | Admin Backoffice — dashboard, catalog mgmt, customer mgmt                                      | Pending     |
| 12    | Performance, Security, SEO Hardening — CWV, OWASP, PCI, GDPR                                   | Pending     |
| 13    | Production Readiness — load testing, DR, monitoring, runbooks                                  | Pending     |

Each phase is closed with: **Review → Audit → Refactor → Optimize**, and is not considered complete until that cycle is signed off.

## Glossary

- **PDP** — Product Detail Page
- **PLP** — Product Listing Page
- **OMS** — Order Management System
- **PIM** — Product Information Management
- **RUM** — Real User Monitoring
- **SSR** / **RSC** — Server-Side Rendering / React Server Components
- **i18n / l10n** — Internationalization / Localization
- **CWV** — Core Web Vitals
- **ADR** — Architecture Decision Record
- **CART_ATTRIB** — Cart attribution model
- **SLO** — Service Level Objective
