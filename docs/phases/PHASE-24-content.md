# PHASE 24 — Content & Marketing Systems (Blog, Banner, Campaign, FAQ, Static Pages)

## Summary

Five parallel content-marketing subsystems delivered to production-ready standard. All
five share the same architectural shape (lib with service/store split, deterministic
test factories, 4-7-3 lib/api/ui structure) but each owns a distinct domain model and
business rule set. Combined delta: **42 new test files, 438 new tests**, full suite
**239 files / 3,389 tests passing** with **0 new TypeScript errors** beyond the
pre-existing 8 from PHASE 09.

## Subsystems at a glance

| Subsystem | Domain | Lib specs | API | UI tests | Total |
|---|---|---|---|---|---|
| **Blog** | Articles, categories, comments | 5 (28) | 1 spec / 3 routes (39) | 3 (61) | **128** |
| **Banner** | Promotional placements | 5 (45) | 1 spec / 2 routes (11) | 3 (18) | **74** |
| **Campaign** | Multi-channel marketing | 5 (57) | 1 spec / 2 routes (12) | 3 (19) | **88** |
| **FAQ** | Multi-locale knowledge base | 5 (47) | 1 spec / 2 routes (10) | 3 (19) | **76** |
| **Static Pages** | SEO-friendly content | 5 (40) | 1 spec / 2 routes (11) | 2 (21) | **72** |

## Architecture

```
apps/web/src/
├── lib/<domain>/
│   ├── <domain>-types.ts          (pure types)
│   ├── <domain>-config.ts         (constants, enums, validators)
│   ├── <domain>-errors.ts         (typed error classes + normalize*)
│   ├── <domain>-helpers.ts        (pure utility functions)
│   ├── <domain>-store.ts          (in-memory Map<string, T> data store + list/get helpers)
│   ├── <domain>-service.ts        (mutating ops + business rules + state transitions)
│   ├── <domain>-route-store.ts    (singleton accessor for API routes)
│   ├── <domain>-events.ts         (event log)
│   ├── index.ts                   (barrel re-export)
│   └── <domain>-*.spec.ts × 5     (one per lib file with logic)
├── app/api/v1/<domain>/
│   ├── route.ts                   (GET list, POST create)
│   ├── [id]/route.ts              (GET, PATCH, DELETE, action POST)
│   └── route.spec.ts              (covers all verbs + actions + validation)
└── components/<domain>/
    ├── <domain>-types.ts          (View models + toView + buildAnalytics)
    ├── <domain>-test-fixtures.ts  (buildXxx factories + seed arrays)
    ├── <domain>-sample-data.ts    (buildXxxSeed composer)
    ├── <domain>-store.ts          (zustand client store + persist)
    ├── ToneBadge.tsx              (5-tone color system)
    ├── [Card|List|Detail|AnalyticsPanel|TabBar].tsx
    ├── <Domain>Page.tsx           (orchestrator)
    ├── index.ts
    └── <domain>-{components,helpers,store}.spec.ts(x)   (2-3 spec files)
```

## Domain models

### Blog
- **7 statuses** × 7 category codes × 4 comment statuses.
- Featured / pinned / allowComments flags; reading-time + word count via helpers.
- Comments threaded with parentId; status transitions draft→[published,archived].
- Bulk publish/unpublish for authors; tag chips; SEO meta.

### Banner
- **10 placements** (homepage_hero, category_top, pdp_inline, …) × **8 types** (hero, slider, sidekick, inline, modal, sticky, interstitial, notification) × **6 statuses** × **8 audiences**.
- State machine: draft→[scheduled,active,archived], scheduled→[active,paused,draft,archived], active→[paused,expired,archived], paused→[active,archived], expired→[archived,draft], archived→[draft].
- `autoExpireBanners(store, atIso)` flips expired→archived at sweep time.
- Tracks impressions / clicks / conversions; `view` increments counters, `click` records CTR, `conversion` records attributed revenue.

### Campaign
- **7 statuses** × 9 channels (email, sms, push, web, social, affiliate, influencer, retargeting, partner) × 6 goals × 10 types.
- KPI panel (impressions, clicks, conversions, spend, revenue, ROI, CTR, CVR).
- `trackCampaignSpend` rejects when would exceed budget.
- `scheduleCampaign` requires future date.
- `autoCompleteCampaigns` flips active→completed when endAt < atIso.
- Critical view-builder rule: `toCampaignView` must shallow-copy kpis (`kpis: { ...c.kpis }`) — see "Bug patterns" below.

### FAQ
- **3 statuses** × 5 locales (en, es, fr, de, ja) × item/category dual model.
- Categories hierarchical (parentId); `itemCount` auto-maintained on item create/update/delete + category transfer.
- `searchFaqItems` logs to `searchLog[]` and feeds `listZeroResultSearches` and `listTopSearchTerms` for analytics.
- Helpful / not-helpful voting; helpful-rate computed via `computeHelpfulRate`.
- State transitions: draft→[published,archived], published→[draft,archived], archived→[draft].
- UI renders a zero-result searches amber alert section so support teams can spot content gaps.

### Static Pages
- **3 statuses** × **18 templates** (about, contact, terms, privacy, cookies, accessibility, shipping, returns, payment, warranty, careers, press, stores, sustainability, loyalty, gift_cards, size_guide, custom) × **15 sectionTypes** (header, hero, body, rich_text, image, video, cta, form, faq, testimonial, stats, team, locations, press_release, gallery).
- SEO fields: seoTitle, seoDescription, seoKeywords, canonicalUrl, ogImageUrl.
- Parent/child hierarchy; `deleteStaticPage` 409s when children exist.
- Multi-locale support; navigation surfaces top-level published pages.
- Sections ordered by `order` field; sortable, mixed media (image/video/cta).
- State transitions: draft→[published,archived], published→[draft,archived], archived→[draft].

## Common patterns

### Test factory
Every domain has a `buildXxx(overrides?: Partial<X>)` factory returning a fully-valid default
instance. Seeds build 6–10 realistic items so list pages show pagination / empty states.

### Service / store split
- **store** — pure data access: `getXById`, `listAllX`, `listXByStatus`, sequence + audit log.
- **service** — all mutating ops (`createX`, `updateX`, `deleteX`), state transitions, and
  business rules. Imports helpers + errors + the store functions it needs.

### Client store
Each UI subdir owns a zustand store hydrated from `localStorage` (`meridian.<domain>.v1`).
`_resetForTests()` exported for unit tests. `reset()` clears ALL UI state (activeTab, filters,
searchTerm, selectedId) — not just view.

### ToneBadge
Identical 5-tone component in every subdir (`success | info | warning | danger | neutral`).
Emoji-free, semantic color tokens (emerald/sky/amber/rose/stone) using Tailwind classes.

### API routes
- `route.ts` — GET list (with `q`, `top`, `navigation`, `includeUnpublished` params) + POST create.
- `[id]/route.ts` — GET one, PATCH, DELETE, plus a POST action handler.
  - Actions: `view`, `share`, `helpful`, `publish`, `unpublish`, `archive`, `click`, `conversion`, `trackView`, `trackShare`, `trackSpend`, `voteHelpful`.
- Every endpoint returns `{ error: { code, message, statusCode, param? } }` on failure, normalized
  via `normalizeXError`.

## Bug patterns observed and fixed during build

1. **View-builder reference sharing** (`campaign.ts:130`): `toCampaignView(c)` returned
   `kpis: c.kpis` — same reference, so mutating `view.items[0].kpis.clicks` in a test
   mutated the underlying store. Fixed to `kpis: { ...c.kpis }`. Same issue for
   `metadata` in section view.

2. **Wrong import source for `searchMatch`** (`faq-service.ts`): imported `searchMatch`
   from `faq-store` (where it does not exist). Moved to `faq-helpers`. Same for
   `pages-service.ts` where `listPublishedStaticPages` was needed and `searchMatch`
   is in `pages-helpers`.

3. **Duplicate slug validation** (`pages-service.ts:41`): `createStaticPage` must call
   `getStaticPageBySlug` BEFORE creating, not after.

4. **Children-before-parent delete** (`pages-service.ts:166`): `deleteStaticPage` must
   check `listStaticPagesByParent(store, id)` and 409 if non-empty.

5. **State-transition keying** (`pages-service.ts:175`): `allowedTransitions[existing.status]`
   is `string[] | undefined` with `noUncheckedIndexedAccess`. Always use `?.includes(to)`.

6. **`exactOptionalPropertyTypes` strict mode**: test factories that pass
   `ctaUrl: undefined`, `parentId: undefined`, `ctaLabel: undefined` violate this flag.
   Solution: omit the property entirely (use `Partial<T>` spread).

7. **Analytic-builder `void` args**: when analytics functions take `topViewed` /
   `topHelpful` arrays as parameters, those args MUST be assigned to the result.
   Easy bug: declare the arg, then `void` it and initialize the field to `[]`.

8. **Search filter defaults to published-only**: API and lib search functions default
   `includeUnpublished=false`. Tests that search for content created without an explicit
   status (which becomes draft) need `includeUnpublished=true` or `status: 'published'`
   in the fixture.

9. **Singleton store in API tests**: each test file mocks `@/lib/<domain>/<domain>-route-store`
   with a fresh in-memory store and clears it in `beforeEach` / `afterEach`.

10. **`@testing-library/react` `act`**: every `useXStore.getState().setY(...)` call inside
    a test that has a rendered component MUST be wrapped in `act()` or React logs a warning
    and the test may flake.

11. **View-builder deep copy of nested arrays**: `searchKeywords: [...p.searchKeywords]`,
    `seoKeywords: [...p.seoKeywords]`, `relatedPageIds: [...p.relatedPageIds]`,
    `availableLocales: [...p.availableLocales]`, `metadata: { ...s.metadata }`. Without
    spread, the view holds live references.

12. **Zustand `set({ view: rebuildView() })`**: any mutating action that changes the
    underlying store must call `rebuildView()` and `set` the result, otherwise the
    React subscription never fires.

## Test results

```
Test Files  239 passed (239)
     Tests  3389 passed (3389)
  Duration  326s
```

Pre-PHASE 24: 2951 tests. Delta: +438 (128 blog + 74 banner + 88 campaign + 76 faq + 72 pages).

## TypeScript

```
npx tsc --noEmit
```

**0 new errors** introduced. Pre-existing 8 from PHASE 09 (auth, layout, middleware,
api-client) remain unchanged. PHASE 24 added no new TS errors. All five subsystems
are typed end-to-end (lib → service → API → store → components).

## File counts per subsystem

| Subsystem | Lib (.ts) | Lib specs | API (.ts) | API specs | UI (.ts/.tsx) | UI specs | Total |
|---|---|---|---|---|---|---|---|
| Blog | 9 | 5 | 6 | 3 | 17 | 3 | 43 |
| Banner | 9 | 5 | 2 | 1 | 12 | 3 | 32 |
| Campaign | 9 | 5 | 2 | 1 | 12 | 3 | 32 |
| FAQ | 9 | 5 | 2 | 1 | 12 | 3 | 32 |
| Static Pages | 9 | 5 | 2 | 1 | 12 | 2 | 31 |
| **Total** | 45 | 25 | 14 | 7 | 65 | 14 | **170** |

## What ships

- 5 fully-typed in-memory domain models with state machines, business rules, and analytics.
- 5 REST API surfaces under `/api/v1/{blog, banners, campaigns, faqs, pages}` with
  list/get/create/update/delete plus action endpoints.
- 5 client pages (BlogPage, BannerPage, CampaignPage, FaqPage, PagePage) with tab navigation,
  filters, search, list/detail/analytics views, and 5-tone status badges.
- localStorage persistence per domain (`meridian.<domain>.v1`).
- Production-ready: no TODO, no placeholder, no mock data beyond the deterministic seed
  factories that are explicitly exported as test fixtures.

## Next phase

Ready for **PHASE 25** on explicit approval.
