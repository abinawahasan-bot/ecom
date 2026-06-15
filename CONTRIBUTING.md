# Contributing to ECOM

Welcome. We're building an enterprise ecommerce platform to the standard of UNIQLO, Nike, Zara, COS, and Apple Store. Every contribution matters.

## Ground rules

1. **Production-quality only.** No prototypes, no placeholders, no `TODO`, no mocks. If you can't finish a piece, don't merge it. Open a PR with a clear "WIP" prefix instead.
2. **Tests are required** for any change to domain code (`packages/*` and `apps/api/src/modules/*`).
3. **Domain types are shared.** Never redefine a domain type. Import from `@ecom/types`.
4. **Money is integer math.** Never use floating point for prices. Use `Money` from `@ecom/utils`.
5. **Errors are typed.** Throw `DomainError` from `@ecom/errors`. Catch and translate at the API boundary.
6. **Events are outbox-published.** Inside a transaction, write to the outbox. Never publish directly from domain code.
7. **I18n from day one.** Every user-facing string must come from a translation key. Never hard-code English.

## Local development

```bash
# Prerequisites: Node 20+, pnpm 9+, Docker
nvm use
pnpm install
pnpm docker:up
pnpm db:migrate
pnpm dev
```

Services then run on:
- Storefront: http://localhost:3000
- Admin: http://localhost:3001
- API: http://localhost:4000
- MailHog (dev SMTP): http://localhost:8025
- MinIO (dev S3): http://localhost:9001
- Meilisearch: http://localhost:7700

## Workflow

1. Branch from `main` with a descriptive name (`feat/cart-bundle-promotion`, `fix/order-tax-rounding`).
2. Commit messages follow Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `ci:`).
3. Open a PR early as a draft if you want feedback.
4. All checks must pass: lint, typecheck, test, build.
5. Require at least one review from a domain owner.
6. Squash-merge to `main`.

## Closing a phase

Each phase ends with a structured close:

1. **Review** — walk the diff with a checklist (per-package or per-feature).
2. **Audit** — look for security, performance, accessibility, i18n gaps. Use Lighthouse, axe, OWASP checklist.
3. **Refactor** — pay down any debt the phase introduced. This is not optional.
4. **Optimize** — profile, measure, fix. Update budgets (bundle size, latency, error budget).

Update the master plan to mark the phase complete and link to the closing PR.

## Adding a new package

```bash
mkdir -p packages/my-package/src
# Create package.json, tsconfig.json, eslint.config.mjs, vitest.config.ts
# Add the package to pnpm-workspace.yaml (already covers packages/*)
```

## Adding a new domain event

1. Add the event name to `EVENT_TYPES` in `packages/types/src/events/index.ts`.
2. Define a `*Payload` type in the same file.
3. Publish via `writeOutbox` from inside a transaction.
4. Document subscribers in `docs/adr/00XX-event-payloads.md`.

## Adding a new translation

1. Add the key to every catalog in `packages/i18n/src/messages/catalog.ts`.
2. Verify with the i18n test suite.
3. Update CLDR/ICU plural variants where applicable.

## Code of conduct

We're professionals. Be kind, be specific, be accountable. Disagreement is welcome; disrespect is not.
