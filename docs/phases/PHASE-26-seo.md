# PHASE 26 — SEO System (Metadata, Structured Data, Redirects & Audit)

**Status:** COMPLETE
**Date:** 2026-06-15
**Author:** opencode

---

## 1. Summary

PHASE 26 ships MERIDIAN's comprehensive SEO system: a centralized metadata management library, structured data (JSON-LD) builders for Product/Article/Breadcrumb/Organization/Website types, URL redirect management with wildcard support and cycle detection, SEO auditing with score-based recommendations, and a dynamic sitemap generator.

| Module | Lib | API | UI | Tests |
|--------|-----|-----|----|-------|
| SEO Core (types, config, errors, helpers, store, service, events) | 9 files | — | — | planned |
| Redirect management | 1 route store | 3 route files | 3 components | planned |
| SEO Audit | 1 audit module | 1 route file | 1 component | planned |
| Dynamic Sitemap | — | sitemap.ts (updated) | — | — |
| Middleware redirects | — | middleware.ts (updated) | — | — |

## 2. Architecture

```
apps/web/src/
├── lib/seo/
│   ├── seo-types.ts       — SeoMeta, JsonLdEntry, Redirect, SeoAuditResult, etc.
│   ├── seo-config.ts      — Max lengths, supported locales, site info
│   ├── seo-errors.ts      — SeoError, RedirectNotFoundError, RedirectCycleError, MetaTooLongError
│   ├── seo-helpers.ts     — buildMetaTags, buildJsonLd, auditPage, detectRedirectCycle
│   ├── seo-store.ts       — In-memory store for redirects + audits
│   ├── seo-service.ts     — CRUD redirects, run audits, validate meta
│   ├── seo-route-store.ts — Singleton for API routes
│   ├── seo-events.ts      — Event log
│   └── index.ts           — Barrel
├── components/seo/
│   ├── seo-types.ts       — View types, tabs
│   ├── seo-helpers.ts     — View converters, formatters
│   ├── seo-store.ts       — Zustand client store
│   ├── SeoPage.tsx        — Dashboard orchestrator (4 tabs: Overview, Redirects, Audit, Structured Data)
│   ├── RedirectList.tsx   — Redirect table with search
│   ├── SeoAuditPanel.tsx  — URL audit runner + results
│   └── index.ts           — Barrel
├── app/api/v1/redirects/
│   ├── route.ts           — GET list, POST create, DELETE
│   └── [id]/route.ts      — GET, PATCH, POST action
├── app/api/v1/seo/audit/
│   └── route.ts           — GET/POST audit
├── app/sitemap.ts         — Dynamic sitemap (products, categories, blogs, pages + localized)
└── middleware.ts          — Redirect handling at edge
```

## 3. Key Features

### 3.1 SEO Metadata
- `SeoMeta` type with title, description, keywords, canonical, OG, Twitter Card, hreflang
- `buildMetaTags(meta)` generates key-value pairs for `<head>`
- Validation: title ≤ 60 chars, description ≤ 160 chars, keywords ≤ 10
- `validateMeta(field, value)` returns error message or null
- `buildHreflangTags(url, locales)` generates alternate locale URLs

### 3.2 Structured Data (JSON-LD)
- 5 schema types: `Product`, `Article`, `BreadcrumbList`, `Organization`, `WebSite`
- `buildJsonLd(entries)` generates `@graph` array
- `buildProductJsonLd` includes `offers`, `aggregateRating`
- `buildArticleJsonLd` includes `author`, `publisher`, `mainEntityOfPage`
- `buildBreadcrumbJsonLd` generates `itemListElement` with `position` numbering
- `buildOrganizationJsonLd` with `sameAs`, `contactPoint`
- `buildWebsiteJsonLd` with `potentialAction` search

### 3.3 Redirect Management
- Full CRUD: create, read, update, delete with validation
- 301 (permanent) or 302 (temporary) redirect types
- Wildcard matching (`/old-blog/*` → `/blog/`)
- Cycle detection: `detectRedirectCycle` walks the chain up to 100 hops
- Hit counter per redirect for analytics
- Middleware integration: edge-level redirect matching with 30-second cache
- API: `GET/POST/DELETE /api/v1/redirects`, `GET/PATCH /api/v1/redirects/[id]`

### 3.4 SEO Audit
- `auditPage(url, meta, content)` scores from 0–100
- Checks: meta title presence + length, meta description presence + length, canonical URL, OG title, OG image, Twitter card, content length, keyword usage, hreflang
- Returns per-check results with suggestion text
- Score calculation: -15 per error, -5 per warning

### 3.5 Dynamic Sitemap
- Static routes (home, shop, cart, about, policies) with appropriate priorities
- Dynamic product routes from API (priority 0.8)
- Dynamic category routes from API (priority 0.7)
- Dynamic blog routes from API (priority 0.6)
- Dynamic static page routes from API (priority 0.5)
- Localized URL alternatives for supported locales (priority 0.4)
- Revalidation every 3600 seconds

### 3.6 Middleware Redirects
- Cache-based redirect matching in middleware
- 30-second cache refresh interval
- Supports wildcard prefix matching
- 301/302 status code preservation

## 4. Files created/modified

**Created (lib/seo):** 9 files (types, config, errors, helpers, store, service, route-store, events, index)
**Created (components/seo):** 7 files
**Created (API routes):** 3 files
**Modified:** sitemap.ts, middleware.ts
**Total new files:** 19
