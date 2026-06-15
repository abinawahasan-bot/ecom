# PHASE 17 — Cart

Production-grade cart experience for the MERIDIAN storefront.
Built on top of a localStorage-persisted zustand store with full
React Server/Client compatibility, comprehensive a11y, real-world
edge cases, and exhaustive test coverage.

---

## Goals

- Add-to-cart, update, and remove flows usable from any product surface.
- Persistent bag that survives reloads (localStorage, versioned).
- Sticky summary panel with shipping, tax, discount, and free-shipping progress.
- Drawer trigger for header integration.
- Full-page /cart route experience with bulk actions and move-to-wishlist.
- Empty states that encourage continuation.
- A11y-compliant: ARIA labels, focus management, keyboard support, screen-reader hints.
- Pure helpers for server-side rendering of cart-related computations.

---

## Files Created

### Types & Data
- `apps/web/src/components/cart/cart-types.ts` — `CartItem`, `CartItemInput`,
  `CartItemImage`, `CartItemVariant`, `CartItemPrice`, `CartLine`,
  `CartDiscount`, `CartSummary`, `CartShippingPolicy`, `CartTaxPolicy`, `CartSort`.
- `apps/web/src/components/cart/sample-data.tsx` — 5 sample inputs + 5 sample
  items covering in-stock, low-stock, out-of-stock, on-sale, and vendor cases.
  `SAMPLE_CART_NOW = '2026-06-05T12:00:00.000Z'`.

### Store & Hooks
- `apps/web/src/components/cart/cart-store.ts` — Zustand `persist` store
  (localStorage, `meridian.cart.v1`, v1) with:
  - Actions: `add`, `remove`, `removeMany`, `removeByProduct`,
    `updateQuantity`, `updateVariant`, `updateNote`, `clear`,
    `has`, `hasProduct`, `setHydrated`.
  - Pure helpers: `getCartCount`, `getCartItemCount`, `isInCart`,
    `isProductInCart`, `getCartItem`, `getCartItemByProductVariant`,
    `buildLine`, `buildLines`, `buildSummary`, `sortCart`, `filterCart`.
  - Stubs: `applyDiscount` / `clearDiscount` (placeholder for future server-side integration).
- `apps/web/src/components/cart/use-cart.ts` — `useCart()` React hook via
  `useSyncExternalStore` returning full state + actions + derived
  (`count`, `itemCount`, `lines`, `summary`).

### Components
- `apps/web/src/components/cart/add-to-cart-button.tsx` — Variants
  (`primary`, `secondary`, `compact`, `full`, `icon`), sizes
  (`sm`, `md`, `lg`), controlled (`inCart`) + uncontrolled modes,
  `aria-pressed` + `aria-busy` + dynamic `aria-label`.
  States: Add / Adding / Added / In bag / Unavailable.
- `apps/web/src/components/cart/update-cart-item.tsx` — Quantity stepper
  (Minus / Plus / number input with `aria-label="Quantity"`,
  `role="group"`) + variant picker (native `<select>` with pending
  state, Confirm/Cancel buttons). Min/max clamping, remove-on-zero,
  `onQuantityChange` / `onVariantChange` callbacks.
- `apps/web/src/components/cart/remove-from-cart-button.tsx` — Four variants
  (`icon`, `text`, `compact`, `inline`) with optional ConfirmModal
  + `BulkRemoveFromCartButton` (returns `null` when `count === 0`).
  `stopPropagation` on click.
- `apps/web/src/components/cart/cart-line-item.tsx` — Card with image,
  brand, name (`aria-labelledby`), options list, `StockBadge`,
  price, `compareAtPrice` (line-through when on sale), line total,
  optional selectable checkbox, embedded `UpdateCartItem`, move-to-wishlist,
  remove. Layouts: `list` / `compact`.
- `apps/web/src/components/cart/cart-summary.tsx` — `CartSummaryPanel`
  (renamed from `CartSummary` to avoid identifier clash with the
  `CartSummary` type) with free-shipping progress bar
  (`role="progressbar"`, `aria-valuemin/max/now`),
  items / subtotal / savings / discount / shipping / tax / total rows,
  promo code input + apply, checkout link/button (Lock icon),
  continue-shopping link. `dense` flag.
- `apps/web/src/components/cart/cart-empty.tsx` — Empty state with
  `ShoppingBag` icon in paper circle, serif h2, message, primary/secondary
  CTAs, suggestion link, `role="status"`.
- `apps/web/src/components/cart/cart-drawer.tsx` — Wraps `Drawer` primitive
  (right side, size `lg`). Default trigger = bag icon w/ count badge.
  Items rendered as compact `CartLineItem` list inside. Subtotal + checkout
  button + view-bag link. Free-shipping progress strip. Empty state via
  `CartEmpty`. Controlled + uncontrolled open.
- `apps/web/src/components/cart/cart-page.tsx` — Eyebrow "Bag" + serif h1 +
  subtitle. Bulk actions toolbar (select-all, bulk-remove via
  `BulkRemoveFromCartButton`, clear-bag). Grid layout: `1fr 24rem` with
  sticky summary. Uses `CartSummaryPanel` for summary.
- `apps/web/src/components/cart/index.ts` — Barrel with explicit
  `export type` re-exports to avoid duplicate-identifier conflict
  (since `CartSummary` is both a type and a component name).

### Tests
- `cart-store.spec.ts` — 28 tests.
- `use-cart.spec.ts` — 13 tests.
- `add-to-cart-button.spec.tsx` — 12 tests.
- `update-cart-item.spec.tsx` — 15 tests.
- `remove-from-cart-button.spec.tsx` — 15 tests.
- `cart-line-item.spec.tsx` — 20 tests.
- `cart-summary.spec.tsx` — 42 tests.
- `cart-empty.spec.tsx` — 14 tests.
- `cart-drawer.spec.tsx` — 18 tests.
- `cart-page.spec.tsx` — 26 tests.

---

## Test Results

```
Test Files  52 passed (52)
     Tests  1106 passed (1106)
  Duration  184.38s
```

PHASE 16 baseline: 903 tests. PHASE 17 added **203 new tests** (1106 - 903).
PHASE 17 added **10 new test files** (52 - 42).

Cart only:
```
Test Files  10 passed (10)
     Tests  203 passed (203)
```

### TypeScript
`pnpm --filter @ecom/web exec tsc --noEmit`

- 0 PHASE 17 errors.
- 8 pre-existing PHASE 09 errors unchanged (out of scope):
  `src/app/layout.tsx` (1), `src/lib/api-client.ts` (3),
  `src/lib/auth/use-auth.tsx` (2), `src/middleware.ts` (2).

---

## Architecture Decisions

1. **Persistence via `zustand/middleware/persist`**.
   `meridian.cart.v1` key, `version: 1`, JSON storage, `partialize` to
   only persist `items` (not `hydrated` flag).
   `onRehydrateStorage` callback flips `hydrated` to `true`.
   - Rationale: zero-config SSR safety — server renders empty cart, client
     hydrates from localStorage and `useSyncExternalStore` re-renders.

2. **`useSyncExternalStore` for the `useCart` hook**.
   Both `subscribe` and `getSnapshot` are stable references (wrapped in
   `useCallback([])`). `getServerSnapshot` returns the same as `getSnapshot`
   (empty cart) so SSR never crashes.
   - Rationale: zustand already provides `useCartStore(selector)` but
     we expose a curated API surface (one import, full cart interface).

3. **`lineId = cart-${productId}-${variantId}`**.
   Each unique product+variant pair gets a stable line id; adding the same
   product+variant merges quantity rather than creating a duplicate line.

4. **`buildSummary` is pure** (no store dependency).
   It accepts `(items, options)` and returns `CartSummary`. The store
   exposes a `summary()` method for the hook but the pure version is
   importable for server components / API routes.

5. **`applyDiscount` / `clearDiscount` are stubs**.
   They are placeholder actions for future server-side integration; in this
   phase discount data flows in via the `discount` prop on `CartSummaryPanel`.

6. **`CartSummary` type vs `CartSummaryPanel` component**.
   The component is renamed to `CartSummaryPanel` to avoid identifier clash.
   The barrel re-exports the type only; consumers import
   `CartSummaryPanel` explicitly when they need the component.

7. **`<input type="text">` for promo code** (not the UI `Input` primitive).
   Keeps the test surface small (no portal/styled-component lookups).
   `aria-invalid` + `aria-describedby="cart-promo-error"` on error.

8. **Drawer view-bag is a `DrawerClose` button, not a `<Link>`**.
   Drawer close is the primary affordance; explicit navigation to
   `/cart` is achieved by closing the drawer and the user can navigate
   manually. In a real route integration, the view-bag button would
   be a `<Link href="/cart">` that also closes the drawer.

9. **All interactive components are `'use client'`**.
   Reads from store, has local UI state (open / pending variant /
   confirm modal), uses icons.

10. **No comments in code** per system prompt.

---

## Integration Points

- **Phase 16 (Wishlist)** — `CartPage` and `CartLineItem` accept
  `onMoveToWishlist` callbacks. Wire to wishlist `add` to move items.
- **Phase 19 (Checkout)** — `CartSummaryPanel.checkoutHref` defaults
  to `/checkout`. `cart.items` is the single source of truth.
- **Phase 20 (Orders)** — Server-side `buildSummary` mirrors client logic
  for order receipt rendering.

---

## Known Limitations (Intentional)

- `applyDiscount` / `clearDiscount` are stubs pending server-side integration.
- Promo code apply is wired to `onPromoCodeApply` callback only; no
  built-in validation.
- Drawer's view-bag button closes drawer rather than navigating to `/cart`.
  Easy to swap to `<Link>` when route binding is needed.
- No server-side cart sync (guest cart only). Phase 18 will add
  authenticated cart merging on login.

---

## Status

**Complete.** All 203 PHASE 17 tests green. 0 PHASE 17 TS errors.
1106 total tests across 52 test files.

Ready for PHASE 18.
