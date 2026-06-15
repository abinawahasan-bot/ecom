# PHASE 15 — Browse & Navigation

**Status:** Complete
**Theme:** Foundational browsing primitives that turn the storefront into a navigable, filterable, sortable, paginated catalog.
**Quality bar:** UNIQLO / Nike / COS / Apple Store — keyboard-first, screen-reader-correct, production-grade.

---

## 1. What was delivered

A self-contained `browse` component system that powers every list page in the storefront (category, collection, search, sale, new, etc.) plus a sample `/shop` page composing every primitive.

### 1.1 Component groups

| Group | Components | Tests | File |
| --- | --- | --- | --- |
| **Categories** | `CategoryCard`, `CategoryGrid`, `CategoryHeader`, `CategoryMegaMenu`, `CategoryBrowser`, `CategoryListItem`, `CategoryTree` | 38 | `categories.tsx` / `categories.spec.tsx` |
| **Collections** | `CollectionCard`, `CollectionGrid`, `CollectionFeatured`, `CollectionBrowser`, `CollectionTabs`, `CollectionPanels`, `CollectionHeader`, `CollectionSelect` | 41 | `collections.tsx` / `collections.spec.tsx` |
| **Filters** | `FilterGroupSection`, `FilterPanel`, `FilterChips`, `FilterMobile` (+ helpers `getActiveChips`, `getOptionLabel`) | 46 | `filters.tsx` / `filters.spec.tsx` |
| **Sorting** | `SortMenu` (variant dispatch), `SortDropdown`, `SortTabs`, `SortSegmented`, `SortSelect`, `SortDirectionToggle` | 25 | `sorting.tsx` / `sorting.spec.tsx` |
| **Pagination** | `buildPaginationInfo`, `Pagination`, `PaginationInfoView`, `PageSizeSelector`, `LoadMore`, `InfiniteScroll`, `JumpToPage`, `PaginationControl` | 39 | `pagination.tsx` / `pagination.spec.tsx` |
| **Total** | **32 components / 2 helpers** | **189** | |

### 1.2 Supporting infrastructure

- `browse-types.ts` — single source of truth for all browse-related types (`BrowseCategory`, `BrowseCollection`, `FilterOption`, `FilterGroup`, `FilterValue`, `SortValue`, `SortDirection`, `PaginationInfo`, etc.).
- `sample-data.tsx` — production-grade sample fixtures (7 hierarchical categories, 5 collections with season/curator/release-date metadata, 7 filter groups covering category/color/size/price/material/rating/availability, 9 sort options).
- `index.ts` — barrel exporting types, sample data, and every component with its prop type.
- `apps/web/src/app/shop/page.tsx` — sample shop page composing `CategoryBrowser`, `CollectionBrowser`, `CollectionFeatured`, `CollectionTabs`, `FilterPanel`, `FilterChips`, `FilterMobile`, `SortMenu`, `PaginationControl`, `PageSizeSelector` with `sampleCategories`/`sampleCollections`/`sampleFilterGroups`/`sampleSortOptions`. Uses `getActiveChips` + `buildPaginationInfo` to compute derived state.

### 1.3 Test results

```
Test Files  31 passed (31)
     Tests  749 passed (749)
  Duration  88.57s
```

- Previous (PHASE 13): 560 tests in 26 files.
- Current (PHASE 15): **749 tests in 31 files** (+189 new tests, +5 new spec files).
- `tsc --noEmit`: **0 PHASE 15 errors.** 8 pre-existing PHASE 09 errors remain (`layout.tsx`, `api-client.ts`, `use-auth.tsx`, `middleware.ts` — all `process.env` index-signature / `RequestInit` exactOptional issues, unchanged since prior phases).

---

## 2. Design decisions

### 2.1 Types live in their own module

`browse-types.ts` is types-only (no runtime exports, no components). This makes the type system consumable from server code, services, and tests without dragging the React tree with it.

### 2.2 One barrel, not five

`apps/web/src/components/browse/index.ts` re-exports every component, every prop type, every helper, and the sample data. Consumers do:

```ts
import { CategoryBrowser, FilterPanel, sampleFilterGroups, type BrowseCategory } from '@/components/browse'
```

— not five deep imports.

### 2.3 `'use client'` only where required

All browse components are interactive (filter, sort, paginate, expand, navigate keyboard). Even CategoryHeader and CollectionHeader are client components because they call `useId` for stable breadcrumb label keys. No server-only leaks.

### 2.4 `exactOptionalPropertyTypes: true` discipline

The repository enables `exactOptionalPropertyTypes`, so any prop of type `T | undefined` must never receive an explicit `undefined`. Every optional callback is therefore spread conditionally:

```tsx
<Link
  href={category.href}
  {...(onSelect ? { onClick: () => onSelect(category) } : {})}
  className={...}
/>
```

This pattern recurs across the entire browse surface (32 instances in the original draft — see §5 for the cleanup pass).

### 2.5 Filters as a fieldset, not a list

`FilterGroupSection` is built as `<fieldset><legend>...</legend>...</fieldset>` per WAI-ARIA Authoring Practices. The collapse toggle is a sibling `<button>` with `aria-expanded`/`aria-controls` referencing the fieldset's `id`.

- **Checkboxes** (`category`): real `<input type="checkbox">`s.
- **Color swatches** (`color`): `sr-only` checkbox/radio inputs with visible `<label>` swatches, focus ring on the label, checked state drawn via `aria-checked` + the `Check` icon overlay.
- **Size** (`size`): real `<button aria-pressed>` toggles (not radios) so multi-select works.
- **Range** (`price`): two `<input type="range">`s, no library.
- **Search filter**: text input that filters the visible option list (no auto-submit).
- **Rating**: radio stars with `aria-label="4 stars and up"`.

### 2.6 Active chip generation is pure

`getActiveChips(groups, values)` is exported and unit-tested independently. It handles the awkward cases (range tuples get one chip, rating values get a `★ & up` suffix, multi-select arrays get one chip per selected value) without any React. This keeps the chips testable and the consumers' render code trivial.

### 2.7 Pagination as a composable control

Pagination is a family, not a single component:

- `buildPaginationInfo(page, pageSize, totalItems)` — pure helper (clamp page, calc start/end, total pages, `hasNext`/`hasPrev`).
- `<Pagination>` — numbered nav with sibling count, ellipsis, first/last, `aria-current="page"` on active.
- `<PaginationInfoView>` — "Showing 13–24 of 156" with `aria-live="polite"`.
- `<PageSizeSelector>` — native `<select>` (12/24/48/96).
- `<LoadMore>` — button with `aria-busy` and loading state.
- `<InfiniteScroll>` — `IntersectionObserver` (`rootMargin: '200px'`), uses `useRef` for `isLoadingRef` to avoid re-attaching the observer on every render.
- `<JumpToPage>` — form with `<input type="number">` + Go button, validates current and max pages.
- `<PaginationControl>` — composable wrapper that picks any of: numbered / load-more / infinite, optionally with info, page-size, and jump-to-page.

`PaginationControl` lets a page author write one element and get every common pagination affordance:

```tsx
<PaginationControl
  totalItems={156}
  pageSize={24}
  page={1}
  onPageChange={setPage}
  onPageSizeChange={setPageSize}
  layout="numbered"
/>
```

### 2.8 Sort variants collapse to one menu

`SortMenu` dispatches on `variant` to one of: `SortDropdown` (ARIA `menu` w/ `menuitemradio` items + Check icon for active + Arrow/Home/End keyboard nav + auto-focus active item on open), `SortTabs` (roving tabindex, ArrowLeft/Right/Home/End), `SortSegmented` (`role="radiogroup"` w/ `aria-checked`), `SortSelect` (native `<select>`).

`SortDirectionToggle` is composable — attach it to any of the above to add an asc/desc toggle, with `aria-pressed` reflecting state.

### 2.9 Mega menu accessibility

`CategoryMegaMenu` is a proper ARIA `menu`:

- Trigger has `aria-haspopup="menu"` + `aria-expanded` + `aria-controls`.
- Items are `role="menuitem"`, with roving `tabIndex` (only the active item is `tabIndex=0`).
- `ArrowDown` opens and focuses the first item, `ArrowUp` opens and focuses the last, `Escape` closes, click-outside closes, focus returns to trigger.
- `useId` for stable `menuId` / `triggerId` linkage.

### 2.10 Spec patterns

- `userEvent.setup()` for all interactions (matches React Testing Library guidance, not `fireEvent`).
- `fireChange` helper using `Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set` to dispatch a real `change` event for number inputs and range sliders (range inputs don't respond to `userEvent.type`).
- `screen.getAllByRole(...)[0]` always wrapped with `if (!first) throw` (for `noUncheckedIndexedAccess`).
- Conditional spread `{...(cond ? { prop: val } : {})}` for every optional prop that the consumer might pass `undefined` to.
- Native `<input type="checkbox">` / `<button aria-pressed>` are preferred over custom divs — they're tested with `userEvent.click` and `getByRole`.

---

## 3. Spec coverage at a glance

| File | What's covered |
| --- | --- |
| `categories.spec.tsx` | Cards (grid/list/compact/feature), grid/list/compact rendering, empty + heading, header (breadcrumbs, last-aria-current), megamenu (open/close, click-outside, ArrowDown, Esc, onSelect), browser (mega variant, view toggle list/compact, showFeaturedFirst, heading), tree (expand/collapse, active, onSelect). |
| `collections.spec.tsx` | Card variants, grid (empty/heading/list/compact), featured (with/without secondary), browser (featured hide, tabs, switch, showFeaturedFirst, heading), tabs (default/controlled active, onChange, ArrowLeft/Right/Home/End), panels (active only, no-match), header (breadcrumbs, release date, curator), select (onChange, default, controlled). |
| `filters.spec.tsx` | `getOptionLabel`, `getActiveChips` (checkbox/range/radio), FilterGroupSection (label/counts/collapse/onChange/range slider/search/no-matches/selected count/radio/disabled), FilterPanel (active count/Clear all/controlled), FilterChips (empty/emptyLabel/remove/Clear all), FilterMobile (trigger/modal/badge/custom trigger/Apply/Clear/resultCount). |
| `sorting.spec.tsx` | Dropdown (trigger, menu, items, active, onChange, close, Escape, click-outside, ArrowDown, controlled, direction toggle), tabs, segmented (radiogroup + checked), select, direction toggle. |
| `pagination.spec.tsx` | `buildPaginationInfo` (empty/first/middle/clamp/exact), Pagination (render/numbered/aria-current/onPageChange/disabled prev/next/ellipsis/showFirstLast/first-last buttons/click current), InfoView, PageSizeSelector, LoadMore (load-more text/no-more/isLoading/aria-busy), JumpToPage (input/Go/invalid/current), PaginationControl (numbered/hide info/hide page-size/load-more/jump/empty/click page/change size). |

---

## 4. Integration with the rest of the platform

The `browse` system is the data-display layer for every listing page. Typical integration:

```tsx
// apps/web/src/app/shop/page.tsx (already wired up)
const [page, setPage] = useState(1)
const [pageSize, setPageSize] = useState(24)
const [sort, setSort] = useState<SortValue>('featured')
const [values, setValues] = useState<FilterValues>({
  category: ['knitwear', 'outerwear'],
  size: ['m', 'l'],
})
const chips = getActiveChips(sampleFilterGroups, values)
const info = buildPaginationInfo(page, pageSize, 156)
return (
  <main>
    <CategoryBrowser categories={sampleCategories} variant="header" />
    <CollectionBrowser collections={sampleCollections} showFeatured />
    <FilterPanel groups={sampleFilterGroups} value={values} onChange={setValues} />
    <FilterChips chips={chips} onChange={setValues} groups={sampleFilterGroups} />
    <FilterMobile groups={sampleFilterGroups} value={values} onChange={setValues} resultCount={156} />
    <SortMenu options={sampleSortOptions} value={sort} onChange={setSort} variant="dropdown" />
    <PaginationControl
      totalItems={156} pageSize={pageSize} page={page}
      onPageChange={setPage} onPageSizeChange={setPageSize}
      layout="numbered" showInfo showPageSize showJumpToPage
    />
  </main>
)
```

Every callback is server-action-friendly, so this same JSX works on the edge without changes once real product data is wired in.

---

## 5. Cleanup pass (`tsc --noEmit`)

After the first draft, `tsc` flagged 32 errors, all in `browse/`. They were all the same root cause: `exactOptionalPropertyTypes: true` rejects explicit `undefined` for optional props. Resolution:

| Error pattern | Files | Fix |
| --- | --- | --- |
| `Link.onClick: (() => void) \| undefined` | `categories.tsx` (5 sites), `collections.tsx` (6 sites) | Conditional spread: `{...(onSelect ? { onClick: () => onSelect(c) } : {})}` |
| `className: string \| undefined` on wrapper components | `categories.tsx` (1), `collections.tsx` (1), `sorting.tsx` (4) | Spread: `{...(className ? { className } : {})}` |
| `value?: T`, `defaultValue?: T`, `currentOption?: T` on `SortMenu`/`SortDropdown` | `sorting.tsx` (4 sites) | Conditional spread |
| `thumbnail: undefined` in test fixture | `categories.spec.tsx`, `collections.spec.tsx` | Build new object without the key, then cast |
| `heading: string \| undefined` on `CollectionGrid` | `collections.tsx` (1) | Conditional spread |
| Unused imports / vars | `categories.tsx` (`ReactNode`, `isGrid`), `categories.spec.tsx` (`outerwear`), `filters.spec.tsx` (`user` x2), `pagination.tsx` (`SortValue`, `SortDirection`, `totalItems`), `shop/page.tsx` (`CollectionPanels`) | Removed |
| `Array.isArray(v) ? v : [v]` widened to `string[] \| [number, number]` | `filters.tsx` (1) | Added explicit `[number, number]` filter to `getActiveChips` |
| Stray `<Link href={category.href}>` block referencing a non-existent `category` variable inside `CategoryMegaMenu` | `categories.tsx` (1) | Removed (was a leftover from an earlier draft) |

After the pass: `tsc --noEmit` produces **0 PHASE 15 errors** (8 pre-existing PHASE 09 errors remain, all in non-browse files: `src/app/layout.tsx`, `src/lib/api-client.ts`, `src/lib/auth/use-auth.tsx`, `src/middleware.ts`).

---

## 6. What is intentionally NOT in this phase

- **Real data fetching** — the sample data and `useState` wiring in `shop/page.tsx` are illustrative; a real implementation will compose browse components with a server component that fetches products.
- **URL state sync** — filters, sort, page are state-only. URL syncing (`useSearchParams`, `nuqs`, or similar) is a separate concern and is its own phase.
- **Search** — PHASE 14 (Search Experience) was abandoned mid-implementation (autocomplete only) and the entire `search/` folder was deleted. Browse is intentionally search-agnostic; re-introducing search will use the same component primitives (`PaginationControl`, `FilterPanel`, `SortMenu`).
- **Backend filters** — `FilterGroup` covers the option model; the actual filter predicate evaluation lives in the product query layer (deferred to a future data-layer phase).

---

## 7. Files added / modified in this phase

```
apps/web/src/components/browse/browse-types.ts          (new, types)
apps/web/src/components/browse/sample-data.tsx          (new, fixtures)
apps/web/src/components/browse/categories.tsx           (new)
apps/web/src/components/browse/categories.spec.tsx      (new)
apps/web/src/components/browse/collections.tsx          (new)
apps/web/src/components/browse/collections.spec.tsx     (new)
apps/web/src/components/browse/filters.tsx              (new)
apps/web/src/components/browse/filters.spec.tsx         (new)
apps/web/src/components/browse/sorting.tsx              (new)
apps/web/src/components/browse/sorting.spec.tsx         (new)
apps/web/src/components/browse/pagination.tsx           (new)
apps/web/src/components/browse/pagination.spec.tsx      (new)
apps/web/src/components/browse/index.ts                 (new, barrel)
apps/web/src/app/shop/page.tsx                          (new, sample shop)
docs/phases/PHASE-15-browse-navigation.md               (this file)
```

Net new files: 14 (12 source + 1 spec × 5 + 1 sample page + 1 review). No modifications outside `browse/` and the new `shop/` route.

---

## 8. Verification commands

```sh
pnpm --filter @ecom/web test                    # 749 passed
pnpm --filter @ecom/web exec tsc --noEmit       # 0 PHASE 15 errors (8 pre-existing PHASE 09 errors)
```

Manual smoke:

1. `pnpm --filter @ecom/web dev`
2. Visit `http://localhost:3000/shop`
3. Verify: categories header, featured collection, collection tabs, filter panel + chips + mobile trigger, sort dropdown, numbered pagination with info + page-size + jump-to-page.
4. Tab through the page and confirm focus order, `aria-current`, `aria-expanded`, and `aria-checked` match the visible state.

---

## 9. Decision log

| Decision | Rationale |
| --- | --- |
| Types in `browse-types.ts`, not in each component file | Single source of truth; consumable from server/services without React. |
| One barrel `index.ts` | Avoids five deep imports; keeps consumers terse. |
| Conditional spread (`{...(x ? { x } : {})}`) for every optional prop | Required by `exactOptionalPropertyTypes: true`; explicit, predictable, no `?? undefined` hack. |
| `PaginationControl` as the public composable wrapper | Most listing pages want info + page-size + numbered nav. One element gives all of that. |
| `SortMenu` variant dispatch rather than one big component | Keeps each variant's render tree small; CSS/ARIA pattern is genuinely different per variant. |
| Real form controls over custom divs | Native `<input type="checkbox">` and `<button aria-pressed>` get tested for free, are screen-reader-correct by default, and don't need a focus-management library. |
| `useRef` for `isLoadingRef` in `InfiniteScroll` | Avoids re-attaching the `IntersectionObserver` on every render. |
| `getActiveChips` exported as a pure function | Keeps chip logic unit-testable without rendering. |
| Sample page composes every primitive | Demonstrates a realistic page assembly; future pages copy the pattern. |

---

## 10. Next steps (out of scope for this phase)

- Wire browse components to real product query (server component, cursor pagination, edge cache).
- Add URL state synchronization (filters/sort/page in `?q=`, shareable links, back-button support).
- Rebuild PHASE 14 (Search Experience) on top of the same primitives.
- Add `ProductCard` / `ProductCardGrid` (the actual product cells inside the filtered view).
- Persist filter / sort / page-size preferences per user (cookie or account).
