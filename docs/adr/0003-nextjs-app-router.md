# ADR-0003 — Next.js 14 App Router for Storefront & Admin

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

We need a fast, SEO-friendly storefront with internationalized routing, RSC for performance, and a separate admin app with the same primitives.

## Decision

Use Next.js 14 with the App Router and React Server Components. Both storefront and admin share UI primitives from `packages/ui`.

## Consequences

- Server Components by default; client components only where needed (interactivity, hooks).
- Streaming and Suspense for non-critical UI.
- Middleware for locale detection, A/B variant assignment, bot mitigation.
- App Router route groups enable `(marketing)`, `(shop)`, `(checkout)`, `(account)` shells.
