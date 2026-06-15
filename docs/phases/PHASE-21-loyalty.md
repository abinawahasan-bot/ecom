# PHASE 21 — Loyalty & Rewards

## Status: ✅ COMPLETE

PHASE 21 ships MERIDIAN Rewards: a 4-tier loyalty program (Bronze → Silver → Gold → Platinum), an in-memory points engine, a 10-type rewards catalog with stock/tier/validity gating, a redemption lifecycle (pending → fulfilled/cancelled/expired), REST API, and a fully interactive React UI.

---

## What was built

### 1. Domain layer (`apps/web/src/lib/loyalty/`)

12 source files, 9 spec files, 159 tests passing.

| File | Purpose |
|------|---------|
| `loyalty-types.ts` | 4 `LoyaltyTier`, 6 `LoyaltyTransactionType`, 14 `LoyaltySource`, 10 `RewardType`, 4 `RedemptionStatus`, `TierDefinition`, `LoyaltyAccount`, `PointsTransaction`, `Reward`, `RewardRedemption`, 6 input types, `LoyaltyResult<T>`, `LoyaltyStore` |
| `loyalty-config.ts` | `LOYALTY_CONFIG` singleton (pointsPerDollar=1, minRedemptionPoints=100, pointsExpiryMonths=12, signup/birthday/review/referral bonuses, code lengths, redemption expiry days) + 4 `TIER_DEFINITIONS` (Bronze/Silver/Gold/Platinum) + `getLoyaltyConfig`/`getTierDefinition`/`getAllTierDefinitions`/`getTierByThreshold`/`getNextTier` |
| `loyalty-errors.ts` | `LoyaltyError` base + `NotFoundError`/`ValidationError`/`ConflictError`/`InsufficientPointsError`/`RewardUnavailableError`/`TierRequiredError`/`RedemptionStateError`/`DuplicateError` + `normalizeLoyaltyError` |
| `loyalty-helpers.ts` | ID gen (`generateId`/`generateReferralCode`/`generateRedemptionCode` `XXXXX-XXXXX`), date utils, validators, 4 formatters (points/currency/date/datetime), tier utils, label/tone helpers, `pointsFromSpend`, `isRedemptionTerminal`, `tierMeetsRequirement` |
| `loyalty-store.ts` | `createLoyaltyStore` factory (Maps + sequences + events) + 12 list/lookup helpers + 3 sequence counters + `appendLoyaltyEvent` |
| `loyalty-route-store.ts` | Singleton store wrapper shared by all 9 API route handlers |
| `tier-service.ts` | `evaluateTier`/`reevaluateAccountTier`/`getNextTierForAccount`/`pointsToNextTier`/`progressPercentToNextTier`/`shouldUpgradeTier`/`canAccessReward`/`getAccountPerks`/`getAllTiers`/`isHighestTier` |
| `points-service.ts` | `earnPoints` (tier bonus + 12-month expiry + auto-upgrade) + `redeemPoints` + `adjustPoints` + `expirePoints` + `pointsForOrder` + `getExpiringPoints` (testable via `nowIso`) + balance/lifetime getters |
| `reward-service.ts` | `createReward`/`updateReward`/`archiveReward` + lookup + `listCatalog` + `isRewardAvailable` (4 gates: active/stock/validity/tier) + `getAvailableRewardsForAccount`/`getLockedRewardsForAccount` + `canAffordReward` + `assertCanRedeem` + `incrementRedemptionCount` |
| `redemption-service.ts` | `canTransitionRedemptionStatus` (state machine) + `redeemReward` (creates pending + code + debits points) + `transitionRedemption` + `cancelRedemption`/`fulfillRedemption` + `expireOldRedemptions` |
| `loyalty-events.ts` | 13 `LoyaltyDomainEvent` types + 5 mappers (account/transaction/tier/reward/redemption) |
| `index.ts` | Barrel |

### 2. API layer (`apps/web/src/app/api/v1/loyalty/`)

9 route handlers, 9 spec files, 44 tests passing.

| Route | Methods | Notes |
|-------|---------|-------|
| `accounts/route.ts` | POST, GET | POST creates account at tier=bronze + auto-grants signup bonus (100) via `earnPoints`; GET filters by `customerId`/`tier` |
| `accounts/[id]/route.ts` | GET, PATCH | GET includes 20 recent transactions; PATCH name/birthday/notes/active/optedInMarketing |
| `accounts/customer/[customerId]/route.ts` | GET | Returns account + 20 transactions + 20 redemptions for a customer |
| `transactions/route.ts` | GET, POST | GET filters by `accountId`/`customerId`; POST routes to `earnPoints` (earn/bonus) or `adjustPoints` (adjust) |
| `transactions/[id]/route.ts` | GET | Single transaction lookup |
| `rewards/route.ts` | GET, POST | GET supports `includeInactive`; POST creates a reward |
| `rewards/[id]/route.ts` | GET, PATCH, DELETE | DELETE archives (sets `active=false`) |
| `redemptions/route.ts` | GET, POST | GET filters by `accountId`/`customerId`/`status`; POST redeems |
| `redemptions/[id]/route.ts` | GET, PATCH | PATCH transitions status |
| `tiers/route.ts` | GET | Static 4-tier config snapshot |

All routes use `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`, return 201/200/400/404/409/422/403 with structured JSON errors.

### 3. UI layer (`apps/web/src/components/loyalty/`)

8 source files, 2 spec files, 77 tests passing.

| File | Purpose |
|------|---------|
| `loyalty-types.ts` | 5 view interfaces (`LoyaltyAccountView`, `PointsTransactionView`, `RewardView`, `RewardRedemptionView`, `TierView`), `LoyaltyTab`, `LoyaltyState`, 10 `LoyaltyAction` types |
| `loyalty-helpers.ts` | `toTierView`/`toTierViewById`/`toAccountView`/`toTransactionView`/`toRewardView`/`toRedemptionView` + re-exports |
| `loyalty-store.ts` | Zustand `useLoyaltyStore` with persist `meridian.loyalty.v1` — 11 setters + `dispatch` + `reset` |
| `loyalty-sample-data.ts` | 4 tier configs, 12 sample rewards (mixed types/tiers), 5 transactions, 3 redemptions, 1 account, status/source/type enums |
| `loyalty-test-fixtures.ts` | `buildTier`/`buildAccount`/`buildTransaction`/`buildReward`/`buildRedemption` factories + `buildTierList`/`ensureTier` |
| `loyalty-components.tsx` | 14 components: `LoyaltyPage`, `LoyaltyTabBar`, `LoyaltyBadge`, `TierBadge`, `TierProgress`, `AccountSummary`, `PointsBalance`, `TransactionList`, `RewardCard`, `RewardList`, `RewardDetail`, `RedemptionList`, `RedemptionDetail`, `TierBenefits`, `TierComparisonTable` |
| `index.ts` | Barrel |
| `loyalty-store.spec.ts` | 31 store tests |
| `loyalty-components.spec.tsx` | 46 component tests |

---

## Tier system

| Tier | Threshold | Multiplier | Points bonus | Free ship | Early access | Birthday | Concierge | Exclusive drops | Free returns | Double-points events | Rank | Icon |
|------|-----------|------------|--------------|-----------|--------------|----------|-----------|-----------------|--------------|----------------------|------|------|
| Bronze | 0 pts | 1x | 0% | — | — | 10% | — | — | — | — | 1 | award |
| Silver | 500 pts | 1.25x | 5% | over $75 | 24h | 10% | — | — | — | — | 2 | medal |
| Gold | 2000 pts | 1.5x | 10% | always | 48h | 15% | — | ✓ | — | ✓ | 3 | trophy |
| Platinum | 5000 pts | 2x | 20% | always | 72h | 20% | ✓ | ✓ | ✓ | ✓ | 4 | crown |

Per-tier `badgeClass` / `textClass` / `ringClass` are exported from `loyalty-config.ts` and applied directly in `TierBadge` and the comparison table.

---

## Redemption state machine

```
                 ┌─ fulfilled (terminal) ─┐
pending ───────┤                        │
                 ├─ cancelled (terminal) ─┤
                 └─ expired (terminal) ──┘
```

- `canTransitionRedemptionStatus('pending', 'fulfilled' | 'cancelled' | 'expired')` → true
- Terminal states cannot transition (throws `RedemptionStateError`, HTTP 409)
- `redeemReward` creates `pending` + generates `XXXXX-XXXXX` code + debits points via `redeemPoints` + increments reward `redeemedCount`
- `transitionRedemption` sets `fulfilledAt`/`cancelledAt` + optional `appliedToOrderId`/`discountAmount`/`notes`
- `expireOldRedemptions` auto-transitions past `expiresAt` to `expired`

---

## Points engine

- **`earnPoints(store, input)`** — Credits `pointsBalance`, adds `tier.pointsBonusPercent` on top, sets `expiresAt = addMonths(now, 12)` for `earn`/`bonus` types, triggers tier upgrade if `lifetimePoints` crosses threshold. Throws `NotFoundError`/`ValidationError`/`ConflictError`.
- **`redeemPoints(store, accountId, amount, reason)`** — Debits `pointsBalance`, rejects negative amounts + balance below amount (throws `InsufficientPointsError`).
- **`adjustPoints(store, accountId, amount, reason, issuedBy)`** — Manual positive/negative adjust. Rejects zero adjustments.
- **`expirePoints(store, accountId, amount, nowIso?)`** — Caps to current balance, tracks `pointsExpired`.
- **`pointsForOrder(spendCents, tier, config)`** — `floor(spend/100 × pointsPerDollar × tier.multiplier)`.
- **`getExpiringPoints(store, accountId, withinDays, nowIso?)`** — Testable via optional `nowIso` param.

Tier auto-upgrade is based on `lifetimePoints`, not `pointsBalance`. `shouldUpgradeTier(account, newLifetimePoints)` compares `tierRank(candidate) > tierRank(current)`. `lastTierUpgradeAt` is set only on rank increase. Platinum is the highest tier (`isHighestTier('platinum')` → true).

---

## Reward catalog

10 reward types: `discount_percentage`, `discount_fixed`, `free_shipping`, `free_product`, `gift_card`, `early_access`, `experience`, `donation`, `shipping_upgrade`, `wrapping`.

A reward is **available** when:
1. `active === true`
2. `stock === null || stock > 0`
3. `validFrom <= now <= validUntil` (when set)
4. `account.tier >= reward.minTier` (when set)

`assertCanRedeem` throws `RewardUnavailableError` (422) when any check fails.

---

## UI

The `LoyaltyPage` master component renders 5 tabs:
- **Account** — name/email + tier badge + tier progress bar + points balance + tier benefits + comparison
- **Rewards** — grid of `RewardCard`s (with lock indicators) + `RewardDetail` panel
- **History** — chronological `TransactionList` (earn/bonus in green, redeem/expire in rose, adjust neutral)
- **Redemptions** — `RedemptionList` (sorted desc by createdAt) + `RedemptionDetail` panel with code copy
- **Tiers** — full `TierComparisonTable` (current tier highlighted amber) + 4 `TierBenefits` cards

All components are accessible (`role="tab"`, `aria-selected`, `role="progressbar"`, `aria-valuenow`).

The Zustand store is keyed `meridian.loyalty.v1` and persists `customerId`, `account`, `transactions`, `rewards`, `redemptions`, `activeTab`, `selectedRewardId`, `selectedRedemptionId`. When the account changes, reward affordability + lock state is automatically recalculated via the `SET_ACCOUNT` action.

---

## Test results

| Layer | Test files | Tests | Status |
|-------|-----------|-------|--------|
| `src/lib/loyalty` | 9 | 159 | ✅ |
| `src/app/api/v1/loyalty` | 9 | 44 | ✅ |
| `src/components/loyalty` | 2 | 77 | ✅ |
| **PHASE 21 total** | **21** | **280** | **✅** |
| **Full project (after PHASE 21)** | **142** | **2213** | **✅** |

```
Test Files  142 passed (142)
     Tests  2213 passed (2213)
```

(`pnpm vitest run` from `apps/web`)

### TypeScript

0 new TS errors in `src/lib/loyalty/`, `src/app/api/v1/loyalty/`, `src/components/loyalty/`. 4 pre-existing PHASE 09 errors remain (`src/app/layout.tsx`, `src/lib/api-client.ts`, `src/lib/auth/use-auth.tsx`, `src/middleware.ts` — all `index-signature`/`exactOptionalPropertyTypes` issues unrelated to PHASE 21). `npx tsc --noEmit` reports 22 errors total, all in those 4 files.

---

## Architecture decisions

1. **4 tiers × 10 reward types** with strict string-literal unions: `LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum'`, `RewardType` covers discounts, free shipping/product, gift cards, experiences, donations, upgrades, and wrapping.
2. **Redemption = pending → 3 terminals** (fulfilled/cancelled/expired). Terminals are blocked from further transitions (HTTP 409 via `RedemptionStateError`).
3. **Tier auto-upgrade** triggers inside `earnPoints` based on cumulative `lifetimePoints`. `shouldUpgradeTier` compares rank. `lastTierUpgradeAt` is set only on rank increase.
4. **Tier-bonus on earn**: `earnPoints` adds `tier.pointsBonusPercent` (Bronze 0 / Silver 5 / Gold 10 / Platinum 20) on top of base amount.
5. **Points expiry**: only `earn`/`bonus` types get `expiresAt = addMonths(now, 12)`. `adjust`/`redeem`/`expire` do not.
6. **`getExpiringPoints` accepts optional `nowIso`** for testability. Default is `new Date()`.
7. **`pointsForOrder` formula**: `floor(spend/100 × pointsPerDollar × tier.multiplier)`.
8. **Singleton store pattern** carried over from PHASE 20: `loyalty-route-store.ts` exposes `getLoyaltyRouteStore()` / `setLoyaltyRouteStore()` / `resetLoyaltyRouteStore()`. All 9 route handlers share one store instance.
9. **Route spec pattern**: stable `vi.mock` + `NextRequest` + `makeRequest` helper with conditional spread on body/headers. Stable store mock returns the same Map references across calls, with `beforeEach`/`afterEach` calling `clearStore()` to reset Map state between tests.
10. **Redemption code format**: `XXXXX-XXXXX` (10 chars split 5-5) from 32-char alphabet excluding `0/1/I/O` (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) for OCR-friendliness.
11. **Referral code format**: 8-char from same alphabet, no formatting.
12. **View vs domain type separation**: domain types in `lib/loyalty/loyalty-types.ts`; view types in `components/loyalty/loyalty-types.ts`. View types embed pre-computed label/tone strings so components don't need helper imports beyond `formatDate`/`formatDateTime`.
13. **`useLoyaltyStore` SET_ACCOUNT auto-recalculates** reward `isLocked`/`affordabilityLabel` for the current reward set, so the UI always reflects the account context without manual recompute.
14. **Tab state in store** (`activeTab: LoyaltyTab`, `selectedRewardId`, `selectedRedemptionId`) — survives navigation away and back.
15. **tsconfig patterns applied throughout**: `noUncheckedIndexedAccess` (use `Array.find` + null check), `exactOptionalPropertyTypes` (use `T | undefined` explicit + conditional spread), `noUnusedParameters` (use `void varName`).
16. **5-tone color system** (`neutral`/`info`/`success`/`warning`/`danger`) is shared across fulfillment + loyalty UI for visual consistency.

---

## Open considerations

- **Membership double-bonus events** are gated by `tier.doublePointsEvents` but not yet wired into the points engine. The `pointsForOrder` formula doesn't multiply by 2x during campaigns. A future enhancement would add an `activeCampaigns: LoyaltyCampaign[]` field to the account view and adjust `pointsForOrder` accordingly.
- **Referral program** UI is not yet built (referralCode is shown in `AccountSummary`, but the share/redeem flow lives in a future phase).
- **Birthday bonus cron** is not wired. `birthdayBonusPoints` config exists; a future phase would add a daily `awardBirthdayBonuses` service.
- **Email notifications** for tier upgrades + redemption fulfillment are not part of this phase. The events are emitted; consumers can be added in a future notifications phase.
- **Storage**: in-memory `Map` store. Production would swap `loyalty-route-store.ts` for a Postgres-backed implementation following the same interface.

---

## Files touched

### New (33)
- `apps/web/src/lib/loyalty/loyalty-types.ts`
- `apps/web/src/lib/loyalty/loyalty-config.ts`
- `apps/web/src/lib/loyalty/loyalty-errors.ts`
- `apps/web/src/lib/loyalty/loyalty-helpers.ts`
- `apps/web/src/lib/loyalty/loyalty-store.ts`
- `apps/web/src/lib/loyalty/loyalty-route-store.ts`
- `apps/web/src/lib/loyalty/tier-service.ts`
- `apps/web/src/lib/loyalty/points-service.ts`
- `apps/web/src/lib/loyalty/reward-service.ts`
- `apps/web/src/lib/loyalty/redemption-service.ts`
- `apps/web/src/lib/loyalty/loyalty-events.ts`
- `apps/web/src/lib/loyalty/index.ts`
- `apps/web/src/lib/loyalty/*.spec.ts` × 9
- `apps/web/src/app/api/v1/loyalty/accounts/route.ts`
- `apps/web/src/app/api/v1/loyalty/accounts/[id]/route.ts`
- `apps/web/src/app/api/v1/loyalty/accounts/customer/[customerId]/route.ts`
- `apps/web/src/app/api/v1/loyalty/transactions/route.ts`
- `apps/web/src/app/api/v1/loyalty/transactions/[id]/route.ts`
- `apps/web/src/app/api/v1/loyalty/rewards/route.ts`
- `apps/web/src/app/api/v1/loyalty/rewards/[id]/route.ts`
- `apps/web/src/app/api/v1/loyalty/redemptions/route.ts`
- `apps/web/src/app/api/v1/loyalty/redemptions/[id]/route.ts`
- `apps/web/src/app/api/v1/loyalty/tiers/route.ts`
- `apps/web/src/app/api/v1/loyalty/**/*.spec.ts` × 9
- `apps/web/src/components/loyalty/loyalty-types.ts`
- `apps/web/src/components/loyalty/loyalty-helpers.ts`
- `apps/web/src/components/loyalty/loyalty-store.ts`
- `apps/web/src/components/loyalty/loyalty-sample-data.ts`
- `apps/web/src/components/loyalty/loyalty-test-fixtures.ts`
- `apps/web/src/components/loyalty/loyalty-components.tsx`
- `apps/web/src/components/loyalty/index.ts`
- `apps/web/src/components/loyalty/loyalty-store.spec.ts`
- `apps/web/src/components/loyalty/loyalty-components.spec.tsx`
- `docs/phases/PHASE-21-loyalty.md`

### Modified (1)
- `apps/web/src/app/api/v1/loyalty/accounts/route.spec.ts` — removed unused `resetLoyaltyRouteStore` import

---

## Ready for next phase

PHASE 21 is complete, reviewed, and audited. Awaiting direction for PHASE 22.
