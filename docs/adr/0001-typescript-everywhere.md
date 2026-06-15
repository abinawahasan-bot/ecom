# ADR-0001 — Use TypeScript Everywhere

- **Status:** Accepted
- **Date:** 2026-06-04
- **Deciders:** Principal Architect, Principal Frontend, Principal Backend

## Context

We need a single language across the entire stack to reduce context switching, share types, and avoid translation layers between services.

## Decision

All apps and packages are written in TypeScript with `"strict": true` and `"noUncheckedIndexedAccess": true`. We do not introduce additional languages.

## Consequences

- Domain types in `packages/types` are shared by storefront, admin, and API.
- Database schemas in `packages/db` are the source of truth, and `InferSelectModel` / `InferInsertModel` types flow out from there.
- `any` is banned in `tooling/eslint-config/rules/no-explicit-any.cjs` for domain code.
