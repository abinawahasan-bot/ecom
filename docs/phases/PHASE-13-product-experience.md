# PHASE 13 — Product Experience

## Status
**Complete.** All 6 product components built, fully typed (React 19 RC), fully accessible, and verified by **560/560 passing tests** (218 new product tests + 342 prior phase tests).

## Scope
Build the production-grade product experience: gallery, variant selection, detail page, listing, reviews, and Q&A. Each component is self-contained, composes the PHASE 11 primitives, and uses MERIDIAN design tokens.

## Components delivered

| # | Component | File | Tests | Notes |
| --- | --- | --- | --- | --- |
| 1 | Product Gallery | `apps/web/src/components/products/product-gallery.tsx` | 20 | Grid/stacked/carousel layouts, thumbnail rail with WAI-ARIA tabs, hover-zoom with cursor tracking, fullscreen viewer modal, keyboard nav (←/→/Esc). |
| 2 | Variant Selection | `apps/web/src/components/products/variant-selection.tsx` | 33 | Color swatches, size buttons (with OOS line-through, low-stock dot), dropdown groups, controlled + uncontrolled state, sr-only live announcements, plus `QuantityStepper` (12 tests). |
| 3 | Product Detail Page | `apps/web/src/components/products/product-detail.tsx` | 38 | Full PDP composing gallery + variants + stepper, breadcrumbs, rating summary, low-stock messaging, add-to-cart (disabled until all variants chosen), wishlist toggle, share modal with copy-to-clipboard, sustainability tags, shipping/returns list, accordions, recently-viewed carousel, related-products grid. |
| 4 | Product Listing | `apps/web/src/components/products/product-listing.tsx` | 46 | Sticky filter sidebar + mobile drawer, checkbox/radio/range/color filters, sort (price/rating/newest/popularity/title), grid/list view, pagination, active filter chips, empty state, controlled/uncontrolled modes, pure helper functions exported (`filterItems`, `sortItems`). |
| 5 | Reviews | `apps/web/src/components/products/reviews.tsx` | 43 | Average rating + recommend percentage, distribution bar chart, facet filters (size/verified/photo), 4 sort modes, pagination, write-review modal with star rating radiogroup, character counter, validation, ARIA live status. |
| 6 | Product Q&A | `apps/web/src/components/products/product-qa.tsx` | 38 | Question/answer cards, vote on questions and answers, expand/collapse with ARIA, search (matches question + answer body), category filters, ask-question modal with validation, sort by recent/helpful, pagination, sign-in prompt when unauthenticated. |

**New tests: 218. Total: 560 across 26 spec files.**

## Architecture decisions

1. **All components compose PHASE 11 primitives.** ProductCard, Button, Modal, ReviewCard. No new visual idioms invented.
2. **Type-safe data props, no internal state for product data.** Every component exports its `XxxData` / `XxxProps` interface. Parent pages own the data and pass it down.
3. **Server-component safe by default, client only when needed.** ProductDetail, Reviews, ProductQA, and ProductListing are `'use client'` because they own interactive state (selections, filters, modals). ProductGallery itself is RSC-safe and only uses client hooks for zoom/fullscreen.
4. **Accessibility is the default.**
   - Every section is `<section>` with `aria-labelledby` pointing to its heading.
   - Variant selection uses full WAI-ARIA radio group pattern with `aria-checked` + `aria-disabled`.
   - Reviews use the recommendation badge with explicit ARIA labelling.
   - Q&A uses disclosure pattern (`<button aria-expanded aria-controls>`).
   - Modals use Radix Dialog (already in PHASE 11) with `aria-describedby` for status text.
   - Form fields all have `<label>` (sometimes `sr-only`).
   - Live regions: search results announce matches, write-review and ask-question forms announce success/error via `role="status"` / `role="alert"`.
5. **`exactOptionalPropertyTypes: true` compliance.** All spread-prop patterns use the `...(x !== undefined ? { key: x } : {})` idiom to satisfy the strict setting. The `?? defaultValue` idiom is used where defaults are appropriate.
6. **Helper functions exported from listing.** `filterItems` and `sortItems` are pure functions that callers can use to pre-compute or unit-test the filter/sort logic independently of React.
7. **Conditional external control.** Every component supports both controlled (`activeValues`, `selected`, `quantity`) and uncontrolled (internal state) modes. External `onChange` is called whether controlled or not.
8. **Hydration-safe counting.** All percentages and counts are computed via `useMemo` and are deterministic across SSR/CSR.

## Test approach

- Each spec uses `@testing-library/react` with real roles/queries (no `data-testid` hunting).
- User actions use `userEvent.setup()` for buttons/inputs; `fireEvent` only used for form submit / change when `userEvent` is unreliable.
- Filter/sort helpers have their own dedicated `describe` blocks for direct unit testing.
- For time-based and DOM-internal logic (radios, toggles, modals), tests are deterministic and don't rely on timers.
- The PDP test renders the full product with all sections populated, so the integration of gallery + variants + stepper + add-to-cart is tested end-to-end.

## Test results
```
Test Files  26 passed (26)
     Tests  560 passed (560)
  Duration  ~36s
```

## TypeScript status
- PHASE 13 components: **0 errors**.
- 8 pre-existing PHASE 09 errors remain (layout.tsx, api-client.ts, use-auth.tsx, middleware.ts) — unchanged from prior phases.

## Sample page
- `apps/web/src/app/shop/[slug]/page.tsx` — composes ProductDetail + Reviews + ProductQA on a single product page with `productSampleData`, `sampleReviews`, `sampleQAEntries`.
- `apps/web/src/app/shop/[slug]/listing-data.ts` — sample product listing with 6 items (Aura Sweater, Tundra Coat, Glacier Tee, Meridian Trousers, Atlas Shirt, Summit Parka).

## File summary
- 6 main components: `apps/web/src/components/products/*.tsx`
- 6 spec files: `apps/web/src/components/products/*.spec.tsx`
- 1 types module: `apps/web/src/components/products/product-types.ts`
- 1 sample data module: `apps/web/src/components/products/sample-data.tsx`
- 1 barrel: `apps/web/src/components/products/index.ts`
- 1 sample page: `apps/web/src/app/shop/[slug]/page.tsx`
- 1 listing data: `apps/web/src/app/shop/[slug]/listing-data.ts`
- Total LOC across product components: ~3,500

## Key engineering details

- **ProductGallery zoom**: uses cursor-tracking via `mousemove` and `transform-origin` to pan a scaled image. Falls back gracefully on touch (no zoom — the fullscreen viewer is the mobile alternative).
- **VariantSelection swatch rendering**: when an option has `swatchSecondary`, the swatch becomes a 135° gradient split. When `inStock: false`, the X icon overlays the swatch with `mix-blend-difference` so it remains visible on any color.
- **PDP add-to-cart gating**: button is disabled until all variant groups have a selection. The button label changes from "Select options" to "Add to cart · $X" once gating is satisfied. The displayed price multiplies by quantity.
- **PDP share modal**: the URL field is read-only, focused, and a `Copy` button writes to the clipboard. If the platform doesn't support `navigator.clipboard`, the button does nothing (the URL is still focusable/selectable).
- **PDP accordions**: each accordion item is a `<h3>` containing a `<button>` with `aria-expanded` and `aria-controls`. The panel is a `<div role="region" aria-labelledby>` so screen readers can navigate by region.
- **ProductListing filter sidebar**: 240px sticky sidebar on desktop, slide-up drawer on mobile (the drawer traps focus, locks body scroll, and closes on Esc).
- **ProductListing active filter chips**: each chip is its own button with `aria-label="Remove Category filter: sweater"`, so screen readers announce the action correctly.
- **Reviews distribution bar**: rendered with `aria-hidden` because the textual star counts already convey the data; the visual bar is purely cosmetic.
- **Reviews write-review modal**: the star rating uses an ARIA radiogroup so screen readers announce "5 stars" when navigating. The title and body are `required` for native validation, with the JS layer also enforcing max-length.
- **ProductQA search**: matches both the question text and the answer bodies (so searching "wool" finds questions whose answers mention wool).
- **ProductQA merchant answers**: any answer where `isOfficial` or `isMerchant` is true gets a green left border, a Merchant badge, and is sorted to the top of the question. Accepted answers are also pinned to the top.
- **ProductQA pagination**: page state is internal; when the search query changes the page resets to 1 to avoid landing on an empty page.
- **Sample page composition**: a single Next.js dynamic route `/shop/[slug]/page.tsx` composes all 6 PHASE 13 components in production form, demonstrating real-world use.

## Next
- Continue to PHASE 14 (awaiting user direction).
