# ADR-0007 — Money in Minor Units, Integer Math

- **Status:** Accepted
- **Date:** 2026-06-04

## Context

Floating point math is unsafe for money. We need a representation that survives all arithmetic without rounding errors.

## Decision

All monetary amounts are stored as `bigint` minor units (e.g. cents for USD, yen for JPY since JPY has no fractional unit). The `Money` value object wraps the integer with currency code and exposes safe arithmetic.

## Consequences

- No `Number` arithmetic on prices anywhere in domain code.
- Display formatting uses `Intl.NumberFormat` with explicit `style: 'currency'`.
- Tax and discount calculations use the `Money` type; the compiler prevents `price + price` of mismatched currency.
