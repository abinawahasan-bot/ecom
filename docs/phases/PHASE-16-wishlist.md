# PHASE 16 — Wishlist

**Status:** ✅ Complete
**Date:** 2026-06-05
**Brand:** MERIDIAN
**Quality target:** UNIQLO / Nike / Zara / COS / Apple Store enterprise standard.

---

## 1. Overview

Phase 16 delivers a complete, production-ready wishlist experience for the MERIDIAN storefront. The wishlist system allows authenticated and unauthenticated visitors to save products, organize them with notes and quantities, sort and filter the saved collection, share the list via link / email / social, and convert it to a cart. State persists across sessions via localStorage and remains in sync across components using a controlled store + hook.

This phase covers the user-facing wishlist domain. It is fully self-contained: types, state management, persistence, pure helper functions, hooks, primitives (buttons, modal), composed UI (card, list, header, toolbar, empty state), and a full page composition that wires everything together.

## 2. Goals

1. Let users add any product to their wishlist from a single button.
2. Let users remove items with confirmation and bulk-select support.
3. Display saved items with name, brand, image, price, variants, note, stock state, and per-item actions.
4. Sort the list (recently added, name, price ascending, price descending, stock) and filter (all, in stock, on sale).
5. Let users search inside the list (by name, brand, or category).
6. Let users share the list via a copyable URL, an email link, and Facebook / Twitter share.
7. Provide empty states with a clear call to action.
8. Persist state in localStorage and rehydrate on load without hydration mismatch.
9. Be fully testable: every component and the hook have dedicated unit tests.
10. Maintain accessibility: ARIA roles, labels, live regions, keyboard support.

## 3. Architecture

### State management

A single Zustand store is the source of truth for wishlist state. The store uses the `persist` middleware with a stable storage key (`meridian.wishlist.v1`) and explicit `version: 1`. The store persists only the `items` array; in-memory flags such as `hydrated` are not persisted. A `setHydrated(true)` action is invoked from `onRehydrateStorage` so the hook can know when client-side hydration has completed.

The store is created with `create<WishlistState>()(persist(...))`. Actions: `add`, `remove`, `removeMany`, `toggle`, `has`, `clear`, `updateNote`, `setHydrated`. Pure helpers exported alongside: `getWishlistCount`, `isInWishlist`, `getWishlistItem`, `sortWishlist`, `filterWishlist`.

### Hook

`useWishlist` subscribes to the store via `useSyncExternalStore`. Both the `subscribe` and `getSnapshot` functions are wrapped in `useCallback` with empty deps to ensure stable identity across renders. The hook returns a typed object that includes the items array, count, helpers (`has`, `isInWishlist`, `add`, `remove`, `removeMany`, `toggle`, `clear`, `updateNote`), a `sort` and `filter` function, and a `hydrated` flag.

### Persistence + SSR

The component files declare `'use client'`. The hook's `hydrated` flag is used by consumers to avoid hydration mismatches — for example, `AddToWishlistButton` initially renders a neutral icon and only flips to the filled state once `hydrated` is true.

### Component tree

```
WishlistPage
├── WishlistHeader
│   └── WishlistShareModal (only when "Share" is clicked)
├── WishlistToolbar
│   ├── Select-all checkbox
│   ├── Selection actions (Add to bag / Move to bag / Remove / Clear)
│   ├── Sort select
│   └── Filter select
├── WishlistList
│   ├── Search input (optional)
│   └── WishlistItemCard[]
│       ├── Image, brand, name, variants, note
│       ├── Stock badge
│       ├── Price + compare-at
│       ├── Quantity stepper (inline)
│       └── Action buttons (Add to bag / Move to bag / Edit note / Remove)
└── WishlistEmpty (when items.length === 0)
```

Standalone primitives:

- `AddToWishlistButton` — heart toggle, 6 variants, controlled + uncontrolled.
- `RemoveFromWishlistButton` + `BulkRemoveFromWishlist` — icon / text / compact / inline variants, optional `ConfirmModal`.

## 4. Files delivered

| File | Purpose |
| --- | --- |
| `apps/web/src/components/wishlist/wishlist-types.ts` | Public type definitions: `WishlistItem`, `WishlistItemInput`, `WishlistItemImage`, `WishlistItemVariant`, `WishlistShareLink`, `WishlistShareOptions`, `WishlistSort`. |
| `apps/web/src/components/wishlist/wishlist-store.ts` | Zustand store with persist + localStorage. |
| `apps/web/src/components/wishlist/wishlist-store.spec.ts` | 19 tests covering store actions + pure helpers. |
| `apps/web/src/components/wishlist/use-wishlist.ts` | `useWishlist` hook using `useSyncExternalStore`. |
| `apps/web/src/components/wishlist/use-wishlist.spec.ts` | 11 tests covering the hook. |
| `apps/web/src/components/wishlist/add-to-wishlist-button.tsx` | Heart toggle button. |
| `apps/web/src/components/wishlist/add-to-wishlist-button.spec.tsx` | 13 tests for the toggle button. |
| `apps/web/src/components/wishlist/remove-from-wishlist-button.tsx` | Single + bulk remove buttons. |
| `apps/web/src/components/wishlist/remove-from-wishlist-button.spec.tsx` | 14 tests for remove. |
| `apps/web/src/components/wishlist/wishlist-item-card.tsx` | Composed card. |
| `apps/web/src/components/wishlist/wishlist-item-card.spec.tsx` | 25 tests for the card. |
| `apps/web/src/components/wishlist/wishlist-list.tsx` | List with empty state + optional search. |
| `apps/web/src/components/wishlist/wishlist-list.spec.tsx` | 15 tests for the list. |
| `apps/web/src/components/wishlist/wishlist-header.tsx` | Header with count, share, clear all. |
| `apps/web/src/components/wishlist/wishlist-header.spec.tsx` | 12 tests for the header. |
| `apps/web/src/components/wishlist/wishlist-toolbar.tsx` | Toolbar with selection actions. |
| `apps/web/src/components/wishlist/wishlist-toolbar.spec.tsx` | 10 tests for the toolbar. |
| `apps/web/src/components/wishlist/wishlist-empty.tsx` | Empty state component. |
| `apps/web/src/components/wishlist/wishlist-empty.spec.tsx` | 7 tests for the empty state. |
| `apps/web/src/components/wishlist/wishlist-share-modal.tsx` | Share modal with URL copy, email, social. |
| `apps/web/src/components/wishlist/wishlist-share-modal.spec.tsx` | 13 tests for the share modal. |
| `apps/web/src/components/wishlist/wishlist-page.tsx` | Full page composition. |
| `apps/web/src/components/wishlist/wishlist-page.spec.tsx` | 15 tests for the page. |
| `apps/web/src/components/wishlist/sample-data.tsx` | 6 sample `WishlistItem` + 3 sample inputs. |
| `apps/web/src/components/wishlist/index.ts` | Barrel exports. |

## 5. Test results

```
Test Files  11 passed (11)
     Tests  154 passed (154)
  Duration  24.0s
```

Project-wide after Phase 16:

```
Test Files  42 passed (42)
     Tests  903 passed (903)
  Duration  88.5s
```

All 154 wishlist tests pass. Project total grows from 749 → 903 tests (+154 new tests, all green).

## 6. TypeScript

After Phase 16, `tsc --noEmit` reports the same 8 pre-existing Phase 09 errors in `app/layout.tsx`, `lib/api-client.ts`, `lib/auth/use-auth.tsx`, and `middleware.ts`. **0 new TypeScript errors are introduced by Phase 16.**

## 7. Key design decisions

1. **Single Zustand store with persist.** Persisting only `items` and managing a `hydrated` flag separately keeps SSR safe and avoids hydration mismatch flicker.
2. **Native `<select>` for sort and filter.** This mirrors the browse-filters pattern from Phase 15, keeps tests simple (`user.selectOptions`), and avoids Radix Select complexity for a small set of options.
3. **Direct prop pass-through on the share modal.** Extending the underlying `ModalProps` triggered `exactOptionalPropertyTypes` issues; declaring a narrow prop interface and spreading the relevant keys explicitly is cleaner.
4. **Controlled mode in `AddToWishlistButton` only fires callbacks.** When the parent passes `inWishlist`, the button never mutates the store; the parent is the single source of truth. This makes the button embeddable in any view that already owns wishlist state.
5. **`Globe` + `MessageCircle` for Facebook / Twitter.** The installed `lucide-react@1.17` does not export dedicated `Facebook` / `Twitter` icons. `Globe` and `MessageCircle` are visually neutral and accessible.
6. **`ConfirmModal` for destructive actions.** Both single and bulk remove go through the existing `ConfirmModal` from `@/components/ui/modal` for consistent UX and a11y.
7. **Toolbar actions only visible when something is selected.** Keeps the toolbar visually quiet until the user opts into a bulk operation.

## 8. Accessibility

- `aria-pressed` + dynamic `aria-label` ("Add/Remove X to/from wishlist") on the toggle button.
- `aria-busy` on async actions (Add to bag, Move to bag).
- `aria-live="polite"` for selection count and "Copied" feedback.
- `role="alert"` for clipboard copy failure.
- `role="region"` + `aria-label="Wishlist actions"` on the toolbar.
- `aria-labelledby` on each card pointing to the product name heading.
- All form controls have associated labels (search input uses `sr-only` label).
- `stopPropagation` on card-level buttons to avoid triggering parent click handlers.

## 9. Out of scope

- Backend wishlist API (the current store is client-only; the hook is the integration point for a future server-side store).
- Authenticated merge (merging a guest wishlist with a signed-in user's server-side list on login).
- Real share link generation (the share modal accepts a `url` prop; the parent decides how to generate it).
- Internationalization of the static copy (the page is English-only for now; all copy is centralized and ready for i18n).

## 10. Next steps

Await user direction for the next phase. Candidates: PDP, Cart, Checkout, Account, Order History, Reviews, Search (rebuilt from scratch after the Phase 14 abandonment), or any other domain.
