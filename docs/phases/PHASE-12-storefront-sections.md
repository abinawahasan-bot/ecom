# PHASE 12 — Storefront Sections

## Status
**Complete.** All 9 homepage sections implemented, fully typed (React 19 RC), fully accessible, and verified by **342/342 passing tests** (130 new section tests + 212 prior component tests).

## Scope
Build the production-grade homepage sections that compose the storefront. Each section is a self-contained, composable block that:
- Accepts a typed data prop (no mocked data inside the section).
- Renders correctly at mobile, tablet, and desktop breakpoints.
- Uses MERIDIAN design tokens and the PHASE 11 component library.
- Is fully accessible (semantic landmarks, focus rings, ARIA, screen-reader text).
- Has zero TypeScript errors.

## Sections delivered

| # | Section | File | Tests | Notes |
| --- | --- | --- | --- | --- |
| 1 | AnnouncementBar | `apps/web/src/components/sections/announcement-bar.tsx` | 16 | Sticky top bar, dismissible, persistent via `localStorage`, multi-message rotation (manual + auto), tone variants (default/success/warning), CTA link, hydration-safe SSR. |
| 2 | Hero | `apps/web/src/components/sections/hero.tsx` | 15 | 3 image positions (right/left/bottom), 3 themes (light/dark/paper), 3 action variants, full-height option, eyebrow/subtitle/body, Next/Image priority. |
| 3 | FeaturedCollection | `apps/web/src/components/sections/featured-collection.tsx` | 11 | 2/3/4 column grids, split layout with image, CTA link, id-based landmarks. |
| 4 | BestSellers | `apps/web/src/components/sections/best-sellers.tsx` | 15 | Tabbed filtering (ARIA tabs), rank badges (`#1` … `#N`), 2/3/4/5 column grids, light/paper/dark themes. |
| 5 | NewArrivals | `apps/web/src/components/sections/new-arrivals.tsx` | 9 | "New" badge on every card, 2/3/4 column grids. |
| 6 | SeasonalCollection | `apps/web/src/components/sections/seasonal-collection.tsx` | 14 | 7 themes (light/dark/paper + 4 seasonal palettes), date range, image side, 4-product grid + CTA, image-side ordering. |
| 7 | Editorial | `apps/web/src/components/sections/editorial.tsx` | 13 | 3 layouts (feature/grid/list), category + reading time + date metadata, author byline, image links with hover scale. |
| 8 | Newsletter | `apps/web/src/components/sections/newsletter.tsx` | 21 | 3 layouts (inline/stacked/card), 7 themes, onSubmit callback + actionHref fallback, success/error states, perks list with check icons, form status ARIA. |
| 9 | SiteFooter (pre-footer brand statement) | `apps/web/src/components/sections/site-footer.tsx` | 13 | Manifesto block, 3 promise cards with lucide icons, brand image, 3 themes. |

**New section tests: 130. Total test suite: 342 (all passing).**

## Architecture decisions
1. **Section-level components, not page-level.** Each section is a self-contained block that accepts props and renders. The homepage (`src/app/page.tsx`) is the only place where sections are composed and data is passed in. This means sections are reusable for landing pages, A/B variants, and category hubs.
2. **PHASE 11 components used everywhere.** ProductCard, ReviewCard (implicit), and the design tokens are the only visual primitives. Sections add layout, theming, and copy, not new visual idioms.
3. **No section imports another section.** Sections are independent and can be reordered or omitted without breaking the page.
4. **Type-safe data props.** Every section exports its prop interface (e.g. `FeaturedCollectionProps`, `EditorialArticle`). The homepage types its data inline so changes to a section's API surface in TypeScript.
5. **Accessibility is the default, not an opt-in.**
   - Each section is a `<section>` with `aria-labelledby` pointing to its `<h2>`.
   - Tabbed UIs (BestSellers) use the full ARIA tab pattern (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `tabIndex`, `role="tabpanel"`, `aria-labelledby`).
   - Forms (Newsletter) have `<label>` (sr-only), `aria-describedby` for status, `aria-live="polite"` for status, `aria-busy` on submit, native `required` + `type="email"`.
   - Dismissible AnnouncementBar persists in `localStorage` and respects the `prefers-reduced-motion` media query via the global CSS rule.
   - All interactive elements have `focus-visible:ring-2 focus-visible:ring-ink-900`.
6. **Server Components by default, Client Components on demand.** Sections that need state (AnnouncementBar, BestSellers tabs, Newsletter form) start with `'use client'`. Pure presentational sections (Hero, FeaturedCollection, NewArrivals, SeasonalCollection, Editorial, SiteFooter) are RSC-safe. The homepage is a Server Component.
7. **Theming via per-component style maps, not CSS variables.** This keeps the JS bundle self-contained and avoids flash-of-unstyled-content issues. Each theme variant has its own button/input color classes pre-computed.
8. **Next/Image for all imagery.** Every image is rendered through `next/image` with proper `sizes`, `width`/`height`, and `priority` for the hero LCP.

## Test results
```
Test Files  20 passed (20)
     Tests  342 passed (342)
  Duration  ~52s
```

## TypeScript status
- PHASE 12 sections: 0 errors.
- PHASE 11 components: 0 errors.
- 8 pre-existing PHASE 09 errors remain in `src/app/layout.tsx`, `src/lib/api-client.ts`, `src/lib/auth/use-auth.tsx`, `src/middleware.ts` — unchanged from prior phases.

## Homepage composition
`src/app/page.tsx` composes all 9 sections in order:

```
1. AnnouncementBar  (rotating 3 messages, sticky off, dismissible)
2. Hero             (fullHeight, dark image, eyebrow "Winter 2026")
3. FeaturedCollection ("The winter edit", 4 columns)
4. BestSellers      (tabbed All/Home/Kitchen, 4 columns, rank badges)
5. NewArrivals      ("New arrivals", 4 columns, "New" badges)
6. SeasonalCollection ("A quieter season", winter theme, 4 products)
7. Editorial        (feature layout, 1 hero article + 2 secondary)
8. Newsletter       (card layout, light theme, 3 perks)
9. SiteFooter       (manifesto + 3 promises + brand image)
```

The PHASE 11 `Footer` (site chrome) is rendered separately in the global layout below the `<main>` content.

## File summary
- 9 section components: `apps/web/src/components/sections/*.tsx`
- 9 spec files: `apps/web/src/components/sections/*.spec.tsx`
- 1 barrel: `apps/web/src/components/sections/index.ts`
- 1 homepage composition: `apps/web/src/app/page.tsx`
- Total LOC across section components: ~1,200

## Test approach notes
- Tests use real `@testing-library/react` queries (`getByRole`, `getByText`, `getByLabelText`) with jsdom + the same polyfill setup from PHASE 11.
- `vi.useFakeTimers()` + `act()` used for the AnnouncementBar auto-rotation test so the test is deterministic.
- All section tests pass the `data-testid="…-section"` landmark check (verifies the section is a proper landmark) plus a content check (title, body, image alt, CTA href).
- A11y assertions check `role`, `aria-*` attributes, and visible focus rings where applicable.

## Key engineering details
- **Hydration-safe AnnouncementBar** — the bar renders a skeleton during SSR (no message visible) and only swaps to the actual content after `useEffect` runs on the client. This avoids hydration mismatches with the persisted `localStorage` dismissal.
- **Seasonal date range formatter** — collapses to "December 1–31, 2026" when start and end are in the same month, otherwise "December 1, 2026 – January 31, 2026".
- **Tab pattern in BestSellers** — uses the WAI-ARIA Authoring Practices pattern (roving tabindex, `aria-selected`, `aria-controls`, `tabIndex={isActive ? 0 : -1}`, panels with `role="tabpanel"` and `aria-labelledby`).
- **Newsletter with both client + server fallbacks** — if `onSubmit` is given, the form is JS-handled with full state machine (idle/submitting/success/error). If only `actionHref` is given, the form posts natively to the URL. This lets the section be used in marketing contexts where JS may be slow.
- **Per-theme form colors** — every theme has its own `INPUT_STYLES` and `BUTTON_STYLES` map, so the form remains readable on dark, autumn, winter, etc. backgrounds.

## Next
- Continue to PHASE 13 (awaiting user direction).
