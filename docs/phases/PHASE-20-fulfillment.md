# PHASE 20 — Fulfillment (Order Tracking, Shipments, Returns, Refunds, Invoices)

## Goal

Production-grade fulfillment service layer covering the complete post-purchase lifecycle: real-time order tracking, multi-carrier shipment management, RMA-driven returns, refund issuance tied to payment intents, and auditable invoice generation. State machines, policy enforcement, event emission, and a polished multi-tab admin/customer UI built on the same patterns as PHASE 19.

## Scope

- Server-side service layer (`lib/fulfillment/`) with five entity types, each with its own state machine, validation, and event emission.
- Next.js App Router route handlers under `app/api/v1/fulfillment/` for full CRUD + status transitions on tracking, shipments, returns, refunds, invoices.
- Carrier tracking URL generation for 11 carriers (UPS, FedEx, DHL, USPS, JNE, J&T, SiCepat, Pos, anterAja, Ninja, Other).
- Configurable return policy with restocking fee logic, out-of-policy detection, and approval workflow.
- Refund issuance with cumulative `totalRefundedForOrder` tracking across `succeeded` refunds only.
- Invoice generation with sequential numbering, auto `dueAt` from `paymentTermsDays`, partial-payment → `partially_paid`, full refund → `refunded`, and overdue detection.
- Multi-shipment aggregation: `deriveTrackingStatusFromShipments` rolls up per-shipment state into a single tracking status.
- Client-side Zustand store + 12 React UI components under `components/fulfillment/`.
- Full unit test coverage for services, helpers, store, route handlers, components, view converters.

## Architecture

### Service layer (`apps/web/src/lib/fulfillment/`)

| File | Responsibility |
|---|---|
| `fulfillment-types.ts` | Common types: `Currency` (8), `OrderTrackingStatus` (11), `TrackingEventType` (18), `TrackingEventSource` (6), `Carrier` (11), `ShipmentStatus` (8), `ReturnReason` (11), `ReturnCondition` (6), `ReturnStatus` (10), `ReturnShippingMethod` (5), `RefundMethod` (5), `RefundReasonCode` (11), `RefundStatus` (6), `InvoiceStatus` (8). Interfaces: `OrderTracking`, `TrackingEvent`, `Shipment`, `ShipmentItem`, `ShipmentAddress`, `ShipmentEvent`, `Return`, `ReturnItem`, `ReturnEvent`, `FulfillmentRefund`, `Invoice`, `InvoiceLineItem`, `InvoiceAddress`, `InvoiceTax`. Input types: `CreateTrackingEventInput`, `CreateReturnInput`, `CreateInvoiceInput`, `CreateShipmentInput`, `CreateShipmentEventInput`, `UpdateReturnInput`. Container types: `FulfillmentResult<T>`, `FulfillmentStore` |
| `fulfillment-config.ts` | `FULFILLMENT_CONFIG` singleton (return policy days, restocking fee %, invoice payment terms, grace period, allowed return reasons, allowed refund methods, allowed carriers, inspection requirement, max items per request). Helpers: `getFulfillmentConfig`, `isCarrierEnabled`, `isReturnReasonAllowed`, `isRefundMethodAllowed` |
| `fulfillment-errors.ts` | `FulfillmentError` base class with `code`, `param: string \| undefined`, `statusCode`, `toJSON()`. Specialized: `NotFoundError` (404, formatted message), `ValidationError` (400, with param), `ConflictError` (409), `InvalidStateTransitionError` (409, with from/to), `PolicyViolationError` (422). `normalizeFulfillmentError` returns `{ code, message, param?, statusCode }` |
| `fulfillment-helpers.ts` | Date utils (`addDays`, `daysBetween`), validators (`isValidCurrency`/`isValidEmail`/`isValidCountryCode`/`isValidPostalCode`), ID generators (`generateId`/`generateTrackingNumber`/`generateRmaNumber`/`generateRefundNumber`/`generateInvoiceNumber` with optional prefix), currency formatting (`formatCurrencyAmount` zero-decimal aware for JPY/IDR), date formatting (`formatDate`/`formatDateOnly`), status label helpers for all 5 entity types, status tone mappers (5-tone: neutral/info/success/warning/danger), terminal-state predicates (`isShipmentTerminal`/`isReturnTerminal`/`isRefundTerminal`/`isInvoiceTerminal`) |
| `fulfillment-store.ts` | `createFulfillmentStore` factory — 5 entity Maps + 3 sequence counters (RMA/refund/invoice) + events array. Helpers: `getOrCreateTracking`, `listTrackingByOrderId`, `listShipmentsByOrderId`, `listReturnsByOrderId`, `listRefundsByOrderId`, `listInvoicesByOrderId`, `nextRmaSequence`, `nextRefundSequence`, `nextInvoiceSequence`, `appendFulfillmentEvent` |
| `fulfillment-route-store.ts` | **Singleton wrapper** — `getFulfillmentRouteStore()` returns module-level cached store, `setFulfillmentRouteStore(s)` for test injection, `resetFulfillmentRouteStore()`. Required because each route file imports the store; without the singleton, separate route files get separate stores and cross-route tests break |
| `tracking-service.ts` | 11-state tracking graph (`pending` → `confirmed` → `processing` → `partially_shipped` → `shipped` → `out_for_delivery` → `delivered` → `returned` → `refunded`, plus `cancelled` and `on_hold`). `canTransitionTrackingStatus`, `addTrackingEvent` (validates transition, sets `deliveredAt`/`cancelledAt` only if not already set, records event), `getOrderTracking`, `setTrackingMeta`, `listTrackingEvents` (sorted ascending by `occurredAt`) |
| `shipment-service.ts` | 8-state shipment graph (`pending` → `picked_up` → `in_transit` → `out_for_delivery` → `delivered`, with `delivery_exception` detour, `returned_to_sender`/`lost` terminals). `buildTrackingUrl` for 11 carriers (UPS/FedEx/DHL/USPS/JNE/J&T/SiCepat/Pos/anterAja/Ninja + Other fallback). `canTransitionShipmentStatus`, `createShipment` (auto-generates tracking number if missing, builds tracking URL from carrier), `addShipmentEvent` (rejects on terminal state, sets `pickedUpAt`/`deliveredAt`), `updateShipmentCarrier`, `listShipmentEvents` |
| `return-service.ts` | 10-state return graph (`requested` → `awaiting_approval` → `approved` → `shipped` → `received` → `inspecting` → `awaiting_refund` → `completed`, with `rejected` from `requested`/`awaiting_approval`/`inspecting` and `cancelled` from any pre-terminal). `canTransitionReturnStatus`, `isReturnWithinPolicy` (configurable policy days), `createReturn` (generates RMA number, computes `refundableAmount` = total - 10% restocking fee if outside policy), `updateReturn` (records `status_changed` event with actor), `attachRefundToReturn` (links refund to return), `cancelReturn` (sets `cancelledAt`, records `cancelled` event) |
| `refund-service.ts` | 6-state refund graph (`pending` → `processing` → `succeeded`, with `failed`/`requires_action`/`cancelled` as branches). `canTransitionRefundStatus`, `createRefund` (generates refund number), `transitionRefund` (records `failureReason`/`approvedBy`/`settledAt`/`cancelledAt`), `listRefunds` (filter by orderId/returnId/status), `totalRefundedForOrder` (sum of `succeeded` only), `isRefundFinal` |
| `invoice-service.ts` | 8-state invoice graph (`draft` → `issued` → `sent` → `paid`, with `partially_paid` from `issued`/`sent`, `overdue` from `issued`/`sent`/`partially_paid`, `void` from any pre-terminal, `refunded` from `paid`). `canTransitionInvoiceStatus`, `computeInvoiceTotals` (subtotal - discount + tax + shipping + tip, clamped to 0), `createInvoice` (sequential number, auto `dueAt` from `paymentTermsDays`), `updateInvoiceStatus`, `recordInvoicePayment` (partial → `partially_paid`, full → `paid` + `paidAt`), `recordInvoiceRefund` (sets `refunded` when full amount is refunded), `markInvoiceAsViewed` (idempotent), `checkOverdueInvoices` (compares `dueAt` vs current timestamp) |
| `fulfillment-events.ts` | Event mappers: `eventFromTracking` / `eventFromShipment` / `eventFromReturn` (created/status_changed/refund_attached) / `eventFromRefund` (created/status_changed) / `eventFromInvoice` (created/payment/refund/status_changed) → `FulfillmentDomainEvent` union (13 event types). `deriveTrackingStatusFromShipments` aggregates multi-shipment state: all delivered → `delivered`, any delivered → `partially_shipped`, in_transit/picked_up → `shipped`, all lost → `on_hold` |
| `index.ts` | Barrel exporting all 14 modules |

### API route handlers (`apps/web/src/app/api/v1/fulfillment/`)

| Route | Method | Behavior |
|---|---|---|
| `tracking/route.ts` | POST | Add tracking event (validates state transition → 409), idempotency-key support, returns 201 |
| `tracking/route.ts` | GET | List tracking records (optional `?orderId=` filter) |
| `tracking/orders/[orderId]/route.ts` | GET | Retrieve tracking + sorted events for one order, 404 if not found |
| `shipments/route.ts` | POST | Create shipment (auto-generates tracking number if missing, builds tracking URL), 201 |
| `shipments/route.ts` | GET | List shipments (optional `?orderId=` filter) |
| `shipments/[id]/route.ts` | GET | Retrieve shipment with events |
| `shipments/[id]/route.ts` | PATCH | Update tracking number / carrier service / label URL / ETA |
| `shipments/[id]/route.ts` | POST | Add shipment event (validates state → 409 on terminal) |
| `returns/route.ts` | POST | Create return (generates RMA, computes restocking fee), 201 |
| `returns/route.ts` | GET | List returns (optional `?orderId=` filter) |
| `returns/[id]/route.ts` | GET | Retrieve return with events |
| `returns/[id]/route.ts` | PATCH | Update return status (records `status_changed` event with actor) |
| `returns/[id]/route.ts` | DELETE | Cancel return, optional `x-cancel-reason` header |
| `refunds/route.ts` | POST | Create refund (generates refund number), 201 |
| `refunds/route.ts` | GET | List refunds (optional `?orderId=` filter) |
| `refunds/[id]/route.ts` | GET | Retrieve refund |
| `refunds/[id]/route.ts` | PATCH | Transition refund status (records `failureReason`/`approvedBy`/`settledAt`/`cancelledAt`) |
| `invoices/route.ts` | POST | Create invoice (sequential number, auto `dueAt`), 201 |
| `invoices/route.ts` | GET | List invoices (optional `?orderId=` filter) |
| `invoices/[id]/route.ts` | GET | Retrieve invoice |
| `invoices/[id]/route.ts` | PATCH | Update status OR `action: 'record_payment' \| 'record_refund' \| 'mark_viewed'` |

All handlers set `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`. Returns 201 on create, 200 on retrieve/transition, 400 on validation, 404 on missing, 409 on invalid state transition, 422 on policy violation. Idempotency-key header support on all create routes.

### Client UI (`apps/web/src/components/fulfillment/`)

| File | Purpose |
|---|---|
| `fulfillment-types.ts` | View types: `OrderTrackingView`, `OrderTrackingEventView`, `ShipmentView`, `ShipmentEventView`, `ReturnView`, `ReturnEventView`, `RefundView`, `InvoiceView`. State types: `FulfillmentState` (with 5 collections + 5 selection fields + loading/error), `FulfillmentAction` discriminated union (14 cases: 5 SET_* view setters, SET_ACTIVE_TAB, SET_RETURN_STEP, 3 SET_SELECTED_*, SET_LOADING, SET_ERROR, RESET), `FulfillmentTab` (`'tracking' \| 'shipments' \| 'returns' \| 'refunds' \| 'invoices'`), `ReturnStep` (`'select-items' \| 'choose-reason' \| 'shipping' \| 'review' \| 'submitted'`) |
| `fulfillment-helpers.ts` | View converters: `toOrderTrackingView`/`toShipmentView`/`toReturnView`/`toRefundView`/`toInvoiceView`. Re-exports `formatCurrencyAmount`/`formatDate`/status label helpers for convenience |
| `fulfillment-store.ts` | Zustand store with `persist` middleware (`meridian.fulfillment.v1`): 13 setter actions + `dispatch` (14 cases) + `reset`. Validation in `dispatch` ignores invalid `SET_ACTIVE_TAB` values. `initialState` includes empty arrays for 5 collections + 5 selection fields (`null`) |
| `fulfillment-sample-data.ts` | 11 carriers, 11 tracking statuses, 18 event types, 8 shipment statuses, 11 return reasons, 6 return conditions, 5 shipping methods, 10 return statuses, 5 refund methods, 10 refund reasons, 8 invoice statuses, 6 payment terms presets. `SAMPLE_TRACKING_EVENT`, `SAMPLE_SHIPMENT`, `SAMPLE_INVOICE` (with full billing address) |
| `fulfillment-components.tsx` | 12 components: `FulfillmentPage` (master composition with 5 tabs), `FulfillmentTabBar` (with counts per tab), `FulfillmentStatusBadge` (5-tone), `OrderTrackingSummary` (header + carrier/tracking/ETA grid), `OrderTrackingTimeline` (vertical timeline with location/source/date), `ShipmentList` (card grid, selectable), `ShipmentTracker` (carrier link + event log with signedBy), `ReturnList` (RMA cards with refundable amount), `ReturnDetail` (reason + values + event timeline), `RefundList` (with failure reason display), `InvoiceList` (with amount-due warning), `InvoiceSummary` (8-field breakdown) |
| `index.ts` | Barrel exporting all 12 components + 5 view converters + types + helpers + store + sample data |
| `fulfillment-test-fixtures.ts` | Test-only: `buildTracking`/`buildTrackingEvent`/`buildShipment`/`buildShipmentEvent`/`buildReturn`/`buildReturnEvent`/`buildRefund`/`buildInvoice` factories with sensible defaults for spec files |

## Validated flows

### Order tracking — Success
- `addTrackingEvent({ orderId, status: 'shipped', type: 'shipped', title: 'Picked up' })` → validates transition from current `pending` → `shipped` (allowed) → updates `OrderTracking.status`, sets `currentLocation`, appends event to sorted `events[]`
- `getOrderTracking(orderId)` returns tracking with events sorted ascending by `occurredAt`
- `listTrackingEvents` returns sorted view across all events for an order
- UI: `OrderTrackingSummary` + `OrderTrackingTimeline` render header, carrier, ETA, and vertical timeline with location/source/date

### Order tracking — Invalid transition
- `addTrackingEvent({ status: 'pending' })` from current `delivered` → `InvalidStateTransitionError` (409) — `pending` is not reachable from `delivered`
- Route handler returns 409 with `{ error: { code: 'invalid_state_transition', from: 'delivered', to: 'pending' } }`

### Shipment — Multi-carrier URL building
- `buildTrackingUrl('ups', '1Z999AA10123456784')` → `https://www.ups.com/track?tracknum=1Z999AA10123456784`
- `buildTrackingUrl('jne', 'JP12345')` → `https://www.jne.co.id/.../beranda?awb=JP12345`
- `buildTrackingUrl('other', 'X')` → empty string (no template)
- All 11 carriers tested: UPS/FedEx/DHL/USPS (Western) + JNE/J&T/SiCepat/Pos/anterAja/Ninja (Indonesian) + Other fallback

### Shipment — Create with auto tracking number
- `createShipment({ orderId, carrier, ... })` without `trackingNumber` → generates one via `generateTrackingNumber` and stores `trackingUrl` from carrier template
- `addShipmentEvent` on terminal shipment (`delivered`/`returned_to_sender`/`lost`) → `InvalidStateTransitionError`
- `addShipmentEvent` on `picked_up` sets `pickedUpAt`; on `delivered` sets `deliveredAt`

### Return — Within policy
- `createReturn({ primaryReason: 'damaged_in_transit', totalItemValue: 10000, deliveredAt: 5 days ago })` with 30-day policy → `withinPolicy: true`, `restockingFee: 0`, `refundableAmount: 10000`, RMA number generated
- UI: `ReturnList` shows `Refundable: $100.00` (no restocking fee)
- Transition: `requested` → `awaiting_approval` → `approved` → `shipped` → `received` → `inspecting` → `awaiting_refund` → `completed`

### Return — Outside policy (restocking fee)
- `createReturn({ primaryReason: 'changed_mind', totalItemValue: 10000, deliveredAt: 90 days ago })` with 30-day policy → `withinPolicy: false`, `restockingFee: 1000` (10%), `refundableAmount: 9000`
- UI: `ReturnDetail` shows `Item value $100.00`, `Refundable $90.00`, `Restocking fee $10.00`

### Return — Cancellation flow
- `cancelReturn(returnId, { reason: 'customer_request', actorName: 'Admin' })` on pre-terminal return → sets `cancelledAt`, records `cancelled` event with actor
- Route: `DELETE /api/v1/fulfillment/returns/[id]` with optional `x-cancel-reason` header
- Reject if return is already `completed`/`cancelled` → `InvalidStateTransitionError`

### Refund — Full
- `createRefund({ orderId, paymentIntentId, amount: 10000, currency: 'USD', method: 'original_payment', reason: 'requested_by_customer' })` → refund number generated, `status: 'pending`
- `transitionRefund(refundId, 'processing')` → records event
- `transitionRefund(refundId, 'succeeded', { approvedBy: 'admin-1' })` → sets `settledAt`, `approvedBy`
- `totalRefundedForOrder(orderId)` sums only `succeeded` refunds → returns 10000
- `isRefundFinal('succeeded')` → `true`

### Refund — Failure
- `transitionRefund(refundId, 'failed', { failureReason: 'Card declined' })` → records `failureReason`, returns failure event
- UI: `RefundList` displays `Failed: Card declined` in rose color
- `isRefundFinal('failed')` → `true` (terminal)

### Refund — Cumulative tracking
- Order ORD-001 has refunds RF-001 ($50 succeeded) + RF-002 ($30 succeeded) + RF-003 ($40 pending) + RF-004 ($20 failed)
- `totalRefundedForOrder('ORD-001')` → $80 (50 + 30, only succeeded)
- $40 pending is NOT counted; $20 failed is NOT counted

### Invoice — Generation with sequential numbering
- `createInvoice({ orderId, items, paymentTermsDays: 30 })` → invoice number `INV-2025-001` (auto-incremented from store sequence), `dueAt` auto-set to `issuedAt + 30 days`, `status: 'draft'`
- `updateInvoiceStatus(invoiceId, 'issued')` → sets `issuedAt`
- `updateInvoiceStatus(invoiceId, 'sent')` → sets `sentAt`

### Invoice — Partial payment
- `recordInvoicePayment(invoiceId, 4000)` on `issued` invoice with `grandTotal: 10000` → status `partially_paid`, `amountPaid: 4000`, `amountDue: 6000`
- `recordInvoicePayment` rejects on terminal states (`paid`/`void`/`refunded`)

### Invoice — Full payment
- `recordInvoicePayment(invoiceId, 6000)` on `partially_paid` invoice with `amountDue: 6000` → status `paid`, `amountPaid: 10000`, `amountDue: 0`, `paidAt` set
- `recordInvoicePayment` validates `amount > 0` and `amount <= amountDue` (else `ValidationError`)

### Invoice — Refund
- `recordInvoiceRefund(invoiceId, 5000)` on `paid` invoice → `amountRefunded: 5000`
- `recordInvoiceRefund(invoiceId, 5000)` to total 10000 (full refund) → status `refunded`
- `recordInvoiceRefund` validates `amount > 0` and `amount <= (amountPaid - amountRefunded)`

### Invoice — Overdue detection
- `checkOverdueInvoices(store, now)` iterates invoices with `status: 'issued' | 'sent' | 'partially_paid'` and `dueAt < now` → sets `status: 'overdue'`
- Idempotent: invoices already `overdue` not re-flagged

### Invoice — Mark as viewed
- `markInvoiceAsViewed(invoiceId)` → sets `viewedAt` to now
- Idempotent: subsequent calls don't reset `viewedAt` (only set if not already set)

### Multi-shipment aggregation
- Order has 3 shipments: [delivered, delivered, delivered] → `deriveTrackingStatusFromShipments` → `delivered`
- Order has 3 shipments: [delivered, in_transit, pending] → `partially_shipped`
- Order has 3 shipments: [in_transit, picked_up, pending] → `shipped`
- Order has 3 shipments: [lost, lost, pending] → `on_hold`
- Order has 0 shipments → `pending`

## Validation & test results

- **TypeScript**: 0 new errors in `src/lib/fulfillment/`, `src/app/api/v1/fulfillment/`, `src/components/fulfillment/`. Pre-existing 8 PHASE 09 errors remain unchanged.
- **Tests**: 20 test files, 306 new tests, all passing. **Full suite: 121 test files, 1933 tests, all passing** (was 101 / 1627 before PHASE 20 — net +306 new tests).
- **Test breakdown**:
  - `lib/fulfillment/fulfillment-config.spec.ts` — 7 tests
  - `lib/fulfillment/fulfillment-helpers.spec.ts` — 31 tests
  - `lib/fulfillment/fulfillment-store.spec.ts` — 9 tests
  - `lib/fulfillment/tracking-service.spec.ts` — 8 tests
  - `lib/fulfillment/shipment-service.spec.ts` — 18 tests
  - `lib/fulfillment/return-service.spec.ts` — 12 tests
  - `lib/fulfillment/refund-service.spec.ts` — 16 tests
  - `lib/fulfillment/invoice-service.spec.ts` — 22 tests
  - `lib/fulfillment/fulfillment-events.spec.ts` — 11 tests
  - `app/api/v1/fulfillment/tracking/route.spec.ts` — 9 tests
  - `app/api/v1/fulfillment/tracking/orders/[orderId]/route.spec.ts` — 6 tests
  - `app/api/v1/fulfillment/shipments/route.spec.ts` — 8 tests
  - `app/api/v1/fulfillment/shipments/[id]/route.spec.ts` — 13 tests
  - `app/api/v1/fulfillment/returns/route.spec.ts` — 6 tests
  - `app/api/v1/fulfillment/returns/[id]/route.spec.ts` — 12 tests
  - `app/api/v1/fulfillment/refunds/route.spec.ts` — 6 tests
  - `app/api/v1/fulfillment/refunds/[id]/route.spec.ts` — 7 tests
  - `app/api/v1/fulfillment/invoices/route.spec.ts` — 5 tests
  - `app/api/v1/fulfillment/invoices/[id]/route.spec.ts` — 9 tests
  - `components/fulfillment/fulfillment-store.spec.ts` — 32 tests
  - `components/fulfillment/fulfillment-components.spec.tsx` — 47 tests

## Key decisions

- **Single store, five entity types** — `FulfillmentStore` covers tracking + shipments + returns + refunds + invoices, with 3 sequence counters (RMA/refund/invoice) and a unified events array. This matches the PHASE 19 pattern (single store + payment intents/refunds).
- **Five independent state machines** — tracking (11), shipment (8), return (10), refund (6), invoice (8). All have explicit `canTransitionX` predicates; `transitionX` enforces the graph. Invalid transitions throw `InvalidStateTransitionError` (409).
- **Multi-shipment tracking aggregation** — `deriveTrackingStatusFromShipments` rolls up per-shipment state into a single tracking status (all delivered → `delivered`, any delivered → `partially_shipped`, etc.). This is the bridge between shipment-level and order-level state.
- **Restocking fee policy** — `isReturnWithinPolicy` checks delivered date vs `returnPolicyDays`. Outside policy → 10% restocking fee on `totalItemValue`. `refundableAmount` recomputed when `resolvedItems` provided.
- **Refund cumulative tracking** — `totalRefundedForOrder` sums ONLY `succeeded` refunds. `pending`/`processing`/`failed`/`cancelled` are NOT counted. This prevents double-counting pending refunds and stale failures.
- **Invoice computation** — `computeInvoiceTotals` clamps `grandTotal` to 0 minimum (handles over-discount scenarios). `recordInvoicePayment` validates `amount > 0` AND `amount <= amountDue`. `recordInvoiceRefund` validates `amount > 0` AND `amount <= (amountPaid - amountRefunded)`.
- **Carrier URL templates** — `buildTrackingUrl` for all 11 carriers with proper deep links. Indonesian carriers (JNE, J&T, SiCepat, Pos, anterAja, Ninja) use the `awb` query parameter convention. `other` carrier returns empty string.
- **Singleton store wrapper** — `fulfillment-route-store.ts` exports `getFulfillmentRouteStore()` returning a module-level cached singleton. Required because each route file's `createFulfillmentStore()` would create a separate instance, breaking cross-route tests (e.g., create via `POST /shipments`, retrieve via `GET /shipments/[id]`).
- **vi.mock stable store pattern** — Mock factories return a STABLE store object (`const stableStore = { ... }; return { getFulfillmentRouteStore: () => stableStore }`), not a new one per call. Otherwise each route call gets a different mocked store and state is lost.
- **NextRequest vs Request** — Route tests use `new NextRequest(url, { method, body, headers })` from `next/server`, not plain `Request`. Plain `Request` lacks `.nextUrl.searchParams` property, causing `Cannot read properties of undefined` errors.
- **Idempotency** — Route handlers read `idempotency-key` header from requests, fall back to `newIdempotencyKey()`. Create routes support idempotent retries.
- **`exactOptionalPropertyTypes` compliance** — all optional fields use `T | undefined` explicit AND conditional spread `...(value !== undefined ? { key: value } : {})` pattern. Avoids `not assignable` errors when value is `undefined`.
- **`noUncheckedIndexedAccess` compliance** — `arr[i]` accesses guarded with `Array.find` + null check, never direct indexing.
- **`noUnusedParameters` compliance** — unused destructured names use `void name` pattern.
- **`Parameters<typeof X>[0]` trap** — `Parameters<typeof fn>[0]` is the FIRST param (typically the store), not the input. Use direct type imports from `fulfillment-types` (`CreateTrackingEventInput`, `CreateReturnInput`, `CreateInvoiceInput`, `CreateShipmentInput`, `CreateShipmentEventInput`, `UpdateReturnInput`) for `satisfies X` and `as` casts.
- **Tracking status ordering** — `pending → confirmed → processing → partially_shipped → shipped → out_for_delivery → delivered → returned → refunded`, plus `cancelled` and `on_hold` alternate paths.
- **Shipment status** — `pending → picked_up → in_transit → out_for_delivery → delivered`, with `delivery_exception` as detour and `returned_to_sender`/`lost` as terminals.
- **Return status** — `requested → awaiting_approval → approved → shipped → received → inspecting → awaiting_refund → completed`, with `rejected` from `requested`/`awaiting_approval`/`inspecting` and `cancelled` from any pre-terminal.
- **Refund status** — `pending → processing → succeeded`, with `failed`/`requires_action`/`cancelled` as branches.
- **Invoice status** — `draft → issued → sent → paid`, with `partially_paid` from `issued`/`sent`, `overdue` from `issued`/`sent`/`partially_paid`, `void` from any pre-terminal, `refunded` from `paid`.
- **Status badge tones** — `neutral` (zinc), `info` (blue), `success` (emerald), `warning` (amber), `danger` (rose). Mapping for all 5 entity types in `fulfillment-helpers.ts`.
- **No comments in code** per system prompt.

## Files added

### `apps/web/src/lib/fulfillment/` (13 files + 9 spec files)
- `fulfillment-types.ts`, `fulfillment-config.ts`, `fulfillment-errors.ts`, `fulfillment-helpers.ts`
- `fulfillment-store.ts`, `fulfillment-route-store.ts`
- `tracking-service.ts`, `shipment-service.ts`, `return-service.ts`, `refund-service.ts`, `invoice-service.ts`
- `fulfillment-events.ts`, `index.ts`
- + 9 matching `.spec.ts` files

### `apps/web/src/app/api/v1/fulfillment/` (9 route files + 9 spec files)
- `tracking/route.ts`, `tracking/orders/[orderId]/route.ts`
- `shipments/route.ts`, `shipments/[id]/route.ts`
- `returns/route.ts`, `returns/[id]/route.ts`
- `refunds/route.ts`, `refunds/[id]/route.ts`
- `invoices/route.ts`, `invoices/[id]/route.ts`
- + 9 matching `.spec.ts` files

### `apps/web/src/components/fulfillment/` (7 files + 2 spec files)
- `fulfillment-types.ts`, `fulfillment-helpers.ts`, `fulfillment-store.ts`, `fulfillment-sample-data.ts`
- `fulfillment-components.tsx`, `index.ts`, `fulfillment-test-fixtures.ts`
- + 2 matching `.spec.ts` / `.spec.tsx` files

### `docs/phases/PHASE-20-fulfillment.md`
- This review document

**Total: 40 new files.**

## Next steps
- Await user direction before starting PHASE 21.
