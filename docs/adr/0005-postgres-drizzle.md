# ADR-0005 — PostgreSQL + Drizzle ORM

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

Strong consistency is required for orders, inventory, and pricing. We need a relational store with mature tooling and a type-safe query layer.

## Decision

PostgreSQL 16 as the primary store, Drizzle ORM for the query layer. Migrations via `drizzle-kit`.

## Consequences

- SQL-first: Drizzle lets us write SQL when we need to (CTEs, window functions, partial indexes).
- Schemas live in `packages/db/schema/`. One file per bounded context.
- Types inferred from schema: `Customer`, `Product`, `Order`, etc. are the single source of truth.
- Migrations are forward-only, backwards-compatible until explicitly contracted.
