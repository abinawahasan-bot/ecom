# PHASE 23 — Recommendations: Cross-Sell, Upsell & Personalized Homepage

## Status
**Complete** — all 23 phases shipped to production-ready standard.

## Scope
- Cross-sell suggestions (5 rules): `frequently_bought_together`, `complementary_category`, `customers_also_bought`, `category_affinity`, `bundle_suggestion`.
- Upsell suggestions (8 rules): `price_tier_upgrade`, `premium_variant`, `larger_size`, `extended_warranty`, `accessory_addon`, `bundle_upgrade`, `free_shipping_threshold`, `loyalty_tier_unlock`.
- Customer segmentation (8 criterion types): spend, purchase count, recency, category/brand/attribute affinity, loyalty tier.
- Personalized homepage: 14 placements, 9 contexts, 9 strategies, 5 fallback strategies, segment-aware slot resolution, store/cache layouts.
- 9 recommendation strategies: `collaborative_filtering`, `content_based`, `trending`, `best_selling`, `new_arrivals`, `frequently_bought_together`, `customers_also_viewed`, `personalized`, `hybrid`.
- 11 product categories: `apparel`, `footwear`, `accessories`, `outerwear`, `denim`, `knitwear`, `shirts`, `tees`, `headwear`, `bags`, `lifestyle`.
- 10 product attributes: `premium`, `sustainable`, `limited_edition`, `new_arrival`, `bestseller`, `staff_pick`, `eco_friendly`, `organic`, `handcrafted`, `core`.
- 9 currencies: `USD`, `EUR`, `GBP`, `JPY`, `IDR`, `AUD`, `CAD`, `SGD`, plus a generic fallback.
- Customer interactions (8 types): `view`, `add_to_cart`, `remove_from_cart`, `purchase`, `wishlist`, `review`, `search_click`, `refund`.

## Final test counts
| Layer | Test files | Tests |
| --- | --- | --- |
| Lib (PHASE 23) | 12 | 257 |
| API routes (PHASE 23) | 13 | 72 |
| Client components + store (PHASE 23) | 2 | 43 |
| **PHASE 23 delta** | **27** | **+372** |
| **Repo total (193 / 2951)** | 193 | 2951 |

## TypeScript
- **0 new TS errors** introduced.
- 8 pre-existing PHASE 09 errors remain (untouched): `src/app/layout.tsx`, `src/lib/api-client.ts` × 3, `src/lib/auth/use-auth.tsx` × 2, `src/middleware.ts` × 2.

## Files added (33)
### Lib — `apps/web/src/lib/recommendation/`
- `recommendation-types.ts` (442 lines: 9 strategy unions, 9 context, 14 placements, 5 cross-sell rules, 8 upsell rules, 11 product categories, 10 product attributes, 8-segment criterion union, 8-currency, 8-interaction type, `ProductCatalog`, `CustomerInteraction`, `CustomerPreference`, `CustomerSegment`, `RecommendationSet`, `RecommendationItem`, `CrossSellSuggestion`, `UpsellSuggestion`, `HomePageSlot`, `HomePageLayout`, `HomePageSlotResult`, `RecommendationEvent`, `RecommendationStore`, `RecommendationAuditEntry`, 11 input types).
- `recommendation-config.ts` — central configuration.
- `recommendation-errors.ts` — 8 error classes + `normalizeRecommendationError`.
- `recommendation-helpers.ts` — id/code generators, validators, formatters, tone resolvers (`strategyTone`, `crossSellRuleTone`, `upsellRuleTone`, `segmentTierTone`), `cosineSimilarity`, `jaccardIndex`, `isInWindow`.
- `recommendation-store.ts` — 10 Maps + 10 sequence counters + audit log + 7 `listXxx` accessors + 7 `nextXxxSequence`.
- `recommendation-route-store.ts` — singleton wrapper for API routes.
- `recommendation-events.ts` — 24 typed event types.
- `catalog-service.ts` — `createCatalogProduct`, `updateCatalogProduct`, `discontinueCatalogProduct`, `reactivateCatalogProduct`, `searchCatalog`, `listActiveProductsInCatalog`, `listByCategory`, `listByBrand`, `listRelatedSkus`.
- `customer-profile-service.ts` — `recordInteraction`, `bulkRecordInteractions`, `listCustomerHistory`, `getRecentInteractions`, `getPurchaseHistory`, `getViewHistory`, `getMostViewedSkus`, `upsertPreference`, `recordPurchaseStats`, `getPreference`, `listAllCustomerPreferences`, `attachSegmentToCustomer`, `detachSegmentFromCustomer`.
- `segment-service.ts` — `createSegment`, `updateSegment`, `deactivateSegment`, `deleteSegment`, `getSegment`, `listActiveSegments`, `listAllSegments`, `matchCustomerToSegment`, `evaluateCustomerSegments`, `refreshSegmentMemberCount`, `refreshAllSegmentMemberCounts`.
- `cross-sell-service.ts` — `createCrossSellSuggestion`, `updateCrossSellSuggestion`, `deactivateCrossSell`, `getCrossSell`, `listActiveCrossSell`, `listAllCrossSell`, `suggestCrossSellForSku`.
- `upsell-service.ts` — `createUpsellSuggestion`, `updateUpsellSuggestion`, `deactivateUpsell`, `getUpsell`, `listActiveUpsell`, `listAllUpsell`, `suggestUpsellForSku`.
- `recommendation-engine-service.ts` — `generateRecommendations` (9 strategies with graceful fallbacks), `getRecommendationSet`, `listRecommendationSetsForCustomer`, `markItemShown`, `markItemClicked`, `markItemAdded`, `markItemPurchased`, `dismissItem`, `listAllSets`, `listAllItems`, `deleteExpiredSets`. Plus 9 internal `scoreXxx` helpers.
- `personalization-service.ts` — `createHomePageSlot`, `updateHomePageSlot`, `deactivateHomePageSlot`, `getHomePageSlot`, `listActiveHomePageSlots`, `listAllHomePageSlots`, `generatePersonalizedHomePage`, `previewHomePageSlot`, `suggestCrossSellForHomePage`, `suggestUpsellForHomePage`.
- `index.ts` — barrel.

### API routes — `apps/web/src/app/api/v1/recommendation/`
- `catalog/route.ts` + `catalog/[id]/route.ts` — full CRUD with `?reactivate=true` for reactivation.
- `interactions/route.ts` — GET filtered by `customerId`, POST single or bulk array.
- `segments/route.ts` + `segments/[id]/route.ts` — full CRUD with `?hard=true` for hard delete.
- `cross-sell/route.ts` + `cross-sell/[id]/route.ts` — full CRUD plus `?sourceSku=` filter.
- `upsell/route.ts` + `upsell/[id]/route.ts` — full CRUD plus `?sourceSku=` filter.
- `homepage-slots/route.ts` + `homepage-slots/[id]/route.ts` — full CRUD plus `?preview=true` layout generation and `?generate=true` slot preview.
- `generate/route.ts` — ad-hoc set generation.
- `preferences/[customerId]/route.ts` — GET/PATCH for customer preferences.

All 13 routes use `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`, singleton `getRecommendationRouteStore()`, consistent error mapping via `normalizeRecommendationError`.

### UI — `apps/web/src/components/recommendation/`
- `recommendation-types.ts` (218 lines: 14 view types + `RecommendationState` + `RecommendationAction` + 5 `RecommendationTab`).
- `recommendation-helpers.ts` (340 lines: `getRecommendationInitialState`, `reduceRecommendationState`, 9 `toXxxView` converters, `formatPercent`, `formatPriceAmount`, `formatDateLabel`, `formatDateTimeLabel`, `criterionLabel`, `isInWindow`, `summarizeTab`).
- `recommendation-store.ts` — Zustand store with `persist` middleware (key `meridian.recommendation.v1`) and memory storage fallback for SSR.
- `recommendation-sample-data.ts` (224 lines) — 6 products, 4 segments, 2 preferences, 3 cross-sell, 3 upsell, 4 slots, 2 sets, 5 set items, 1 home page layout.
- `recommendation-test-fixtures.ts` (104 lines) — 8 `buildXxx` factories with `Partial<T>` overrides.
- `index.ts` — barrel.
- 18 React components:
  1. `ToneBadge` — 5-tone badge (success / info / warning / danger / neutral).
  2. `StrategyBadge` — strategy label + tone.
  3. `ConfidenceBadge` — confidence label + tone.
  4. `ProductCard` — SKU, name, price, attributes.
  5. `SegmentBadge` — code, name, member count, status.
  6. `CrossSellRuleBadge` — rule label + tone.
  7. `UpsellRuleBadge` — rule label + tone.
  8. `RecommendationItemRow` — rank, SKU, score, engagement.
  9. `RecommendationRail` — set header with strategy and expiry badges, list of items or empty state.
  10. `CrossSellList` — paginated list with selection and "out of window" indicator.
  11. `CrossSellDetail` — full cross-sell view with notes.
  12. `UpsellCard` — rule badge, tier badge, price delta, value proposition.
  13. `SegmentList` — segment list with status and member count.
  14. `SegmentDetail` — segment detail with criteria list (formatted).
  15. `HomePageSlotList` — slot list with placement and strategy badges.
  16. `HomePageSlotDetail` — slot detail with strategy, fallback, segments, dates.
  17. `HomePagePreview` — live preview of a generated home page layout.
  18. `RecommendationTabBar` — 5-tab navigation with counts and summaries.
  19. `RecommendationPage` — orchestrator wiring all 5 tabs.

### Specs
- Lib: 12 spec files (257 tests).
- API: 13 spec files (72 tests).
- Client: `recommendation-store.spec.ts` (16 tests), `recommendation-components.spec.tsx` (27 tests).

## Architecture

### Scoring & fallbacks
- `collaborative_filtering` — cosine similarity on customer interaction vectors. Falls back to `trending` (no history) → `content_based` (no customer).
- `content_based` — jaccard overlap on attributes/collections. Falls back to `best_selling`.
- `trending` — recency-weighted purchase velocity. No fallback needed.
- `best_selling` — lifetime units sold. No fallback.
- `new_arrivals` — launched within window (configurable). No fallback.
- `frequently_bought_together` — co-occurrence in same order. Requires `sourceSku`; falls back to `best_selling`.
- `customers_also_viewed` — co-occurrence in view stream. Requires `sourceSku`; falls back to `trending`.
- `personalized` — weighted blend of customer preference signals. Falls back to `best_selling`.
- `hybrid` — 30% trending + 40% personalized + 30% content-based.

### Validation rules
- `cross_sellRule` and `upsellRule` validators live in `recommendation-helpers.ts`.
- Segment criteria must be non-empty; `lifetime_spend_range` requires `min ≤ max`; numeric criteria must be ≥ 0.
- `upsellRule` requires non-empty `valueProposition`.
- `crossSellSuggestion` enforces uniqueness on the (sourceSku, targetSku, rule) triple.
- `homePageSlot.segmentIds` defaults to `[]` if omitted (fixed during PHASE 23 — original lib had a runtime null-pointer bug caught by the integration test).
- `customerId` from URL is always passed through to `upsertPreference`, so PATCH creates if missing.

### Persistence
- `meridian.recommendation.v1` — persist key (PHASE 21 used `meridian.loyalty.v1`, PHASE 22 used `meridian.inventory.v1`).
- Memory storage fallback for SSR.
- `partialize` saves only `state`; setters are runtime-only.

### Tone system
5-tone system used across all components: `success`, `info`, `warning`, `danger`, `neutral`. Maps to a unified color palette via `toneBg` and `dotBg` records (emerald / sky / amber / rose / stone).

## Bugs caught & fixed during PHASE 23
1. **`getProductBySku` import in `catalog/[id]/route.ts`** — was importing from `catalog-service` (doesn't export it) instead of `recommendation-store`.
2. **`listAllInteractions` and `listInteractionsByCustomer` imports in `interactions/route.ts`** — wrong names; actual exports are `listAllInteractions` (in store) and `getRecentInteractions` (in service).
3. **`getOrCreatePreferences` / `updatePreferences` not exported** — used `getPreference` + `upsertPreference` instead.
4. **`generateHomePageSlot` doesn't exist** — used `previewHomePageSlot` for the `?generate=true` path.
5. **`getRecommendationRouteStore` singleton mock** — all 13 spec files share a single in-memory mock store, with explicit `clearStore()` per `beforeEach` to avoid cross-test pollution.
6. **Module resolution for `[id]/route`** — Vite can't resolve the literal `[id]` in import paths; changed all `[id]/route.spec.ts` files to import from `./route` (since they live in the `[id]/` directory).
7. **`Map()` typo in segments/[id] mock** — was `recommendationSets: Map()` (missing `new`); fixed to `new Map()`.
8. **`previewHomePageSlot` NPE on missing `segmentIds`** — `createHomePageSlot` was setting `segmentIds: input.segmentIds` (could be `undefined`); fixed to default to `[]`.
9. **Empty `criteria` rejected in segments** — tests now use `[{ type: 'lifetime_spend_min', value: 1000 }]`.
10. **Empty catalog returns 201 with empty set, not 422** — engine service returns an empty set for `trending`/`best_selling`/etc. when no candidates; test updated to assert empty set.
11. **`exactOptionalPropertyTypes` issues** — `customerId: undefined` removed from sample data and fixtures in favor of omitting the field.
12. **`ProductCatalog.slug` doesn't exist** — removed `slug` from `ProductView` and from sample data.
13. **`isExpired` not exported from lib** — inlined `new Date(x).getTime() <= Date.now()` in `toRecommendationSetView`.
14. **`isValidPlacement` typo "HomePagePlacement"** — fixed to `RecommendationPlacement` (caught in PHASE 23 lib spec phase).
15. **Unused imports in segment-service spec and store spec** — removed.

## Decisions & trade-offs
- **`RecommendationPlacement` is the single placement type** (no separate `HomePagePlacement`). Used consistently across lib, API, and components.
- **Store singleton per API route** — `recommendation-route-store.ts` exports a module-level instance. Tests reset the maps in `beforeEach`. No cross-route mutation guards needed for PHASE 23 (single tenant, in-memory).
- **Co-occurrence counters default to 0** — confidence / conversion-rate / co-occurrence defaults are all 0 on creation; the create helpers accept overrides but do not require them.
- **Cross-sell / upsell deduped by triple** — same source/target with a different rule is allowed (e.g., `frequently_bought_together` AND `complementary_category` for the same pair).
- **5-tone color system across all components** — no new tones were added in PHASE 23.
- **Sample data has 1 inactive cross-sell and 1 inactive upsell** — to demonstrate the active filter in the UI.
- **Sets have empty `items: []`** — to keep sample data compact; real sets are generated via `/generate` or homepage slot generation.

## Known follow-ups (not in PHASE 23 scope)
- Persistence to a real database (PHASE 26+ will add Postgres/Prisma).
- Real-time CTR / CVR aggregation (currently requires manual PATCH to mark items as shown/clicked/added/purchased).
- A/B test harness for strategies.
- Email placement rendering pipeline (the engine supports it but no email client integration yet).
- Multi-currency price normalization for cross-region recommendations.

## Files modified during PHASE 23 (in addition to new files)
- `apps/web/src/lib/recommendation/personalization-service.ts` — fixed `segmentIds` default to `[]`.

## Reviewer notes
- 0 new TS errors (8 pre-existing PHASE 09 errors remain).
- 0 failing tests.
- Every component has at least one test.
- No `any`, no `as never` for type laundering except in test fixtures for `engagementLabel` and `buildProduct` overrides (where the lib interface is strict).
- All API routes share the same error-handling pattern.
- All UI components are pure (no side effects, no fetch calls).
- 5-tone color system is consistent across the entire app.
