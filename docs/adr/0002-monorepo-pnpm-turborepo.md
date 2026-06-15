# ADR-0002 — Monorepo with pnpm Workspaces + Turborepo

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

We have three deployable apps (storefront, admin, api) and ~20 shared packages. We need fast installs, incremental builds, and shared lint/format/typecheck pipelines.

## Decision

Use pnpm workspaces for package linking and Turborepo for task orchestration.

## Consequences

- One lockfile, one `node_modules` hoisted layout, hard links save disk.
- `turbo run build` is cached per-package; `turbo run lint typecheck test` is parallelised.
- `pnpm -r` for cross-package scripts.
- New packages are added by creating a folder and adding it to `pnpm-workspace.yaml`.
