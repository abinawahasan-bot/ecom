# ADR-0008 — Domain Events via Outbox + Kafka

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

We need reliable delivery of domain events (e.g. `OrderPlaced` → search index, fulfillment, email) without 2PC or distributed transactions.

## Decision

Transactional outbox pattern. Domain writes commit the event row in the same DB transaction; a relay publishes to Kafka. In dev, Kafka is replaced by Redis Streams.

## Consequences

- No event is lost on crash; the relay resumes from the last published LSN.
- Consumers must be idempotent. `event_id` is unique per event and used for dedup.
- Read models (search, analytics, recommendations) are eventually consistent — by design.
