# PHASE 11 — Component Library

## Status
**Complete.** All 10 reusable components implemented, fully typed (React 19 RC), fully accessible, and verified by 212/212 passing tests.

## Scope
Build a production-grade, headless-friendly, design-system-aligned set of UI primitives for the storefront and admin apps. Each component must:
- Be accessible (WCAG 2.2 AA), keyboard navigable, screen-reader friendly.
- Use the React 19 ref-as-prop pattern (no `forwardRef`).
- Use the existing MERIDIAN design tokens (`bg-paper-50`, `text-ink-900`, `font-serif`, etc.).
- Pass unit tests with `vitest` + `@testing-library/react`.
- Have zero TypeScript errors.

## Components delivered

| Component | File | Tests | Notes |
| --- | --- | --- | --- |
| Button | `apps/web/src/components/ui/button.tsx` | 23 | 6 variants × 8 sizes, loading spinner, icon slots, polymorphic. |
| Input | `apps/web/src/components/ui/input.tsx` | 25 | cva, `hint`/`error`, clearable, password toggle, leading/trailing icon, ref-as-prop. |
| Select | `apps/web/src/components/ui/select.tsx` | 21 | Radix Select wrapper, `hint`/`error`, clearable, loading, searchable (with typeahead filtering), groups/options/children, controlled `open`. |
| Modal | `apps/web/src/components/ui/modal.tsx` | 25 | Radix Dialog wrapper, 8 sizes, sr-only description fallback, controlled focus, `useModalOpen` hook, `ConfirmModal`. |
| Drawer | `apps/web/src/components/ui/drawer.tsx` | 14 | Radix Dialog wrapper, 2 sides × 6 sizes. |
| Navbar | `apps/web/src/components/ui/navbar.tsx` | 17 | Logo, search, categories, account menu, wishlist, cart, locale switcher, mobile drawer, announcement bar, sticky/transparent variants. |
| Footer | `apps/web/src/components/ui/footer.tsx` | 14 | 4 columns, external link icons, newsletter (`onSubmit`/`actionHref`), social icons, payment chips, legal links, default copyright with current year. |
| Product Card | `apps/web/src/components/ui/product-card.tsx` | 18 | Image hover, sale/out-of-stock badges, ratings, color swatches, quick-add, wishlist toggle. |
| Cart Card | `apps/web/src/components/ui/cart-card.tsx` | 19 | Quantity stepper, gift wrap, save/remove actions, stock status, line total. |
| Review Card | `apps/web/src/components/ui/review-card.tsx` | 17 | Avatar/initials, verified badge, stars, attributes, photo carousel, seller reply, helpful counter, report action. |

**Total tests: 212 (all passing).**

## Architecture decisions
1. **React 19 ref-as-prop** — every component exposes `ref` as a prop and uses `Ref<T>` from `react`. No `forwardRef`. This matches the React 19 stable API and avoids the React 19 + `@types/react@18` JSX conflict.
2. **Variants via `class-variance-authority`** — Button, Input, Select, Modal, Drawer use `cva` for type-safe variant resolution. Smaller components use plain `Record<>` maps.
3. **Radix UI for dialogs and lists** — `react-dialog` (Modal/Drawer) and `react-select` (Select) provide battle-tested focus management, keyboard navigation, ARIA wiring, and outside-pointer/escape handling.
4. **Polymorphic children** — Modal, Drawer, ConfirmModal accept `ModalTrigger`/`ModalClose`/`DrawerTrigger`/`DrawerClose` as children; the component picks them out and renders them in the right place.
5. **Accessibility-first**:
   - `aria-busy`, `aria-disabled`, `aria-invalid`, `aria-required`, `aria-describedby`, `aria-pressed`, `aria-expanded`, `aria-haspopup` everywhere they apply.
   - `role="group"` and `aria-label` on star ratings (`"Rating: 4.5 out of 5"`).
   - sr-only fallback `DialogPrimitive.Description` for Modal so Radix's mandatory-description warning is satisfied even when no description is provided.
   - Focus rings via `focus-visible:ring-2 focus-visible:ring-ink-900`.
   - All interactive elements reachable by keyboard.
6. **Design tokens** — Every color/size uses MERIDIAN tokens (`paper-50/100/200`, `ink-700/900`, `ember-600/700`, `sage-50/700`, `stone-200/300`, `font-serif`, `font-medium`, `h-9/10/11/12`, etc.). No ad-hoc hex/px values.

## Test results
```
Test Files  11 passed (11)
     Tests  212 passed (212)
  Duration  ~25s
```

## TypeScript status
- PHASE 11 components: 0 errors.
- 8 pre-existing PHASE 09 errors remain in `src/app/layout.tsx`, `src/lib/api-client.ts`, `src/lib/auth/use-auth.tsx`, `src/middleware.ts` — all from the auth/PHASE 09 layer. PHASE 11 added `id` to `ModalProps`, removed an unused `VariantProps` import from `button.tsx`/`input.tsx`, removed `searchHref` from `navbar.tsx`, and added a conditional Render-Trigger pattern in `Modal`/`Drawer` for `<ModalTrigger asChild>` children.

## File summary
- `apps/web/src/components/ui/button.tsx` (107 lines)
- `apps/web/src/components/ui/input.tsx`
- `apps/web/src/components/ui/select.tsx` (303 lines)
- `apps/web/src/components/ui/modal.tsx` (252 lines)
- `apps/web/src/components/ui/drawer.tsx` (137 lines)
- `apps/web/src/components/ui/navbar.tsx` (364 lines)
- `apps/web/src/components/ui/footer.tsx`
- `apps/web/src/components/ui/product-card.tsx` (237 lines)
- `apps/web/src/components/ui/cart-card.tsx` (214 lines)
- `apps/web/src/components/ui/review-card.tsx` (235 lines)
- 10 spec files in `apps/web/src/components/ui/*.spec.tsx`
- `apps/web/vitest.setup.ts` — jsdom polyfills for `hasPointerCapture`/`releasePointerCapture`/`setPointerCapture`/`scrollIntoView`/`showPicker` + `matchMedia`/`ResizeObserver` stubs
- `apps/web/vitest.types.ts` — `@testing-library/jest-dom/vitest` type augmentation

## Key patches
1. **React 19 duplicate types** — root `package.json` pnpm overrides:
   ```json
   "pnpm": {
     "overrides": {
       "@types/react": "npm:types-react@19.0.0-rc.1",
       "@types/react-dom": "npm:types-react-dom@19.0.0-rc.1"
     }
   }
   ```
2. **jsdom polyfills** — Radix v1 uses pointer-capture APIs that jsdom doesn't implement. Polyfilled in `vitest.setup.ts`:
   ```ts
   if (!Element.prototype.hasPointerCapture) {
     Element.prototype.hasPointerCapture = () => false
     Element.prototype.releasePointerCapture = () => {}
     Element.prototype.setPointerCapture = () => {}
   }
   if (!HTMLElement.prototype.showPicker) HTMLElement.prototype.showPicker = () => {}
   if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
   window.matchMedia ||= () => ({ matches: false, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {} })
   window.ResizeObserver ||= class { observe(){} unobserve(){} disconnect(){} }
   ```
3. **Footer social icons** — `lucide-react@1.17.0` removed brand icons (Instagram/Twitter/Youtube/Facebook). Replaced with generic icons (`AtSign`, `Globe`, `LinkIcon`, `Share2`) and mapped by provider name.
4. **Modal description fallback** — Radix Dialog requires a `Description` for accessibility. Modal always renders a `DialogPrimitive.Description`; falls back to `<DialogPrimitive.Description className="sr-only">Dialog</DialogPrimitive.Description>` when no description is provided.
5. **Select filtering** — `filterChildren` walks the rendered children, detects Groups/Items by displayName contains, and uses `data-search-text` for explicit text matching (so descriptions don't break the filter).

## Next
- Continue to PHASE 12 (awaiting user direction).
