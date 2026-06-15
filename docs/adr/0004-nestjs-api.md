# ADR-0004 — NestJS for API

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

Domain-heavy API with many bounded contexts. We need DI, request scoping, interceptors, and a mature module system.

## Decision

NestJS 10 on Node 20 LTS. Modular monolith with clear seams.

## Consequences

- One repo, one process per pod, scaled horizontally.
- Clear module boundaries: `CatalogModule`, `PricingModule`, `CartModule`, `OrderModule`, `PaymentModule`, `ShippingModule`, `TaxModule`, `SearchModule`, `CustomerModule`, `ContentModule`.
- Path to extract: each module already exports a typed service interface; replacing the local provider with an HTTP/gRPC client is a single binding change.
