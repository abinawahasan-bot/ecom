# ADR-0006 — Meilisearch for Product Search

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

We need typo-tolerant, fast product search with faceting, ranking rules, and a stable query DSL.

## Decision

Meilisearch 1.8 as the primary search engine. Index documents are projected from the `Product` write model via the outbox pattern.

## Consequences

- Search reads are decoupled from the write path.
- The `SearchModule` owns the projection; the rest of the system publishes `ProductChanged` events.
- If we outgrow Meilisearch (geo-heavy, complex aggregations), we migrate to Elasticsearch. The `SearchPort` interface is the seam.
