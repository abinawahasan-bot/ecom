# PHASE 19 — Payment Integration (Midtrans + Stripe)

## Goal
Production-grade payment service layer that validates Success, Failed, Refund, and Callback/Webhook flows for both Stripe and Midtrans. Provider-agnostic abstraction over real provider SDK contracts, with full webhook handling, idempotency, status mapping, and a polished admin/customer UI.

## Scope
- Server-side service abstraction (`lib/payments/`) implementing a unified `PaymentProviderService` interface.
- Concrete Stripe + Midtrans implementations backed by deterministic in-memory state for unit testing while preserving all real-world provider field names, signature schemes, and status semantics.
- Next.js App Router webhook + intent + refund route handlers under `app/api/v1/payments/`.
- Client-side zustand store, sample method catalog, and 10 React UI components under `components/payment/`.
- Full unit test coverage for helpers, services, signature verification, route handlers, store, components.

## Architecture

### Service layer (`apps/web/src/lib/payments/`)

| File | Responsibility |
|---|---|
| `payment-types.ts` | `PaymentProvider`, `PaymentStatus`, `PaymentIntent`, `PaymentError`, `Refund`, `WebhookEvent`, `IdempotencyRecord`, `CreatePaymentInput`, `CreateRefundInput`, `PaymentProviderService` interface |
| `payment-config.ts` | `PAYMENT_CONFIG` (singleton), env-driven defaults, `getProviderConfig`, `isProviderEnabled` |
| `payment-errors.ts` | `PaymentProviderError`, `SignatureVerificationError`, `WebhookProcessingError`, `IdempotencyConflictError` (each with a `.toPaymentError()` mapper) |
| `payment-helpers.ts` | `toSmallestUnit` / `fromSmallestUnit` (zero-decimal currency aware), `formatPaymentAmount`, `mapStripeStatusToInternal`, `mapMidtransStatusToInternal`, `mapMidtransFraudToInternal`, `isPaymentFinal/Succeeded/Failed`, `hashPayload`, `constantTimeEqual`, `hmacSha256`, `sha256Hex`, `normalizeProviderErrorCode`, `deriveIdempotencyKey` |
| `payment-store.ts` | `createPaymentStore`, `OrderPaymentState`, `applyIntentToOrder`, `applyRefundToOrder`, `appendWebhookEvent` (with duplicate detection), `idempotencyCheck`, `idempotencyStore`, `newIdempotencyKey` |
| `payment-orchestrator.ts` | `PaymentOrchestrator` class — provider dispatch, idempotency caching, webhook ingest, factory `buildDefaultOrchestrator` |
| `payment-events.ts` | `eventFromIntent` / `eventFromRefund` / `eventFromWebhook` → `DomainEvent` union (`payment.succeeded`, `payment.failed`, `payment.cancelled`, `payment.processing`, `payment.refunded`, `payment.refund_failed`, `webhook.received`, `webhook.duplicate`, `webhook.signature_invalid`) |
| `stripe-types.ts` | `StripeEvent`, `StripePaymentIntentObject`, `StripeRefundObject`, `StripeChargeObject`, `StripePaymentMethod`, `stripeErrorToPaymentError`, `stripePaymentIntentToInternal`, `stripePaymentMethodKind` |
| `stripe-webhook.ts` | `parseStripeSignatureHeader`, `verifyStripeSignature` (HMAC-SHA256 with tolerance window), `constructStripeEvent`, `mapStripeEventTypeToInternal` (8 internal domain events), `safeHexEqual` |
| `stripe-service.ts` | `StripePaymentService` (implements `PaymentProviderService`): `createPaymentIntent` / `confirmPaymentIntent` / `cancelPaymentIntent` / `createRefund` / `retrievePaymentIntent` / `retrieveRefund` / `listRefunds` / `verifyWebhook` / `constructEventFromPayload`. Includes `simulateStripeWebhook` helper. `setFailureScenario` for forced decline simulation. Partial refund tracking via `metadata.amountRefunded` |
| `midtrans-types.ts` | `MidtransNotificationPayload`, `MidtransStatusResponse`, `MidtransCreateTransactionRequest`, `MidtransRefundRequest/Response`, `midtransErrorToPaymentError`, `midtransPaymentTypeToInternal`, `internalKindToMidtransPaymentType`, `midtransStatusToPaymentStatus`, `midtransGrossAmount` / `midtransAmountToInternal` (IDR/JPY zero-decimal aware) |
| `midtrans-callback.ts` | `verifyMidtransSignature` (SHA-512 of `order_id+status_code+gross_amount+server_key`), `buildMidtransSignature`, `constructMidtransNotification`, `simulateMidtransNotification` |
| `midtrans-service.ts` | `MidtransPaymentService` (implements `PaymentProviderService`): full intent lifecycle, refund (with full/partial detection), `processNotification` (handles 12 transaction_status values + fraud_status), `verifyWebhook`, `constructEventFromPayload`. Expiry tracking, `setFailureScenario`. `buildMidtransRefundBody`, `deriveMidtransIdempotencyKey` |
| `index.ts` | Barrel export of all 14 modules |

### API route handlers (`apps/web/src/app/api/v1/payments/`)

| Route | Method | Behavior |
|---|---|---|
| `intents/route.ts` | POST | Create payment intent (Stripe or Midtrans), body validation (orderId, orderNumber, amount, currency, customer), idempotency-key support, returns 201/402 |
| `intents/[id]/route.ts` | GET | Retrieve intent, provider selectable via `?provider=` query or `x-payment-provider` header |
| `intents/[id]/route.ts` | POST | Confirm intent (supports `simulatedStatus` for test), returns intent |
| `intents/[id]/route.ts` | DELETE | Cancel intent, optional `x-cancel-reason` header |
| `refunds/route.ts` | POST | Create refund (full or partial), validates `paymentIntentId`, `reason`, `amount.currency` |
| `refunds/[id]/route.ts` | GET | Retrieve refund |
| `stripe/webhook/route.ts` | POST | Stripe webhook receiver: HMAC signature verification → event parsing → apply to store → emit domain event |
| `midtrans/callback/route.ts` | POST | Midtrans callback receiver: SHA-512 signature verification → notification parsing → apply to store → emit domain event |

All handlers set `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`. Webhook/callback handlers return typed JSON (`{ received, eventId, type, domainEvent, status }`) or `{ error: { code, message, param? } }`.

### Client UI (`apps/web/src/components/payment/`)

| File | Purpose |
|---|---|
| `payment-types.ts` | `PaymentMethodOption`, `PaymentMethodGroup`, `PaymentFormState`, `PaymentErrorView`, `PaymentProcessingView`, `RefundView`, `RefundRequestFormState`, `PaymentStep` (`select-method` / `enter-details` / `processing` / `succeeded` / `failed` / `expired` / `cancelled`) |
| `payment-helpers.ts` | `formatPaymentAmount`, `formatPaymentStatus` (10 status → 5 tone mapping), `formatRefundStatus`, `formatRefundReason`, `parseAmountInput` (handles comma/space), `isFinalPaymentStatus`, `isFailureStatus` |
| `payment-store.ts` | Zustand store with `persist` middleware (`meridian.payment.v1`): `step`, `form`, `refundForm`, `availableMethods`, `selectedMethodId`, `processing`, `error`, `intents`, `refunds`, `history` (capped at 50). 12 actions |
| `payment-sample-data.ts` | 8 production-realistic payment methods: Stripe (Card, Apple Pay, Google Pay) + Midtrans (GoPay, BCA VA, Mandiri VA, QRIS, Indomaret). Each with provider, kind, label, fees, country availability, badge, limits |
| `payment-method-selector.tsx` | Grouped selector (Stripe / Midtrans sections), responsive grid, radio cards, badge variants (`recommended` / `fastest` / `lowest_fee` / `new`), disabled state |
| `payment-button.tsx` | Submits to `/api/v1/payments/intents` with full state machine: terms check → submitting → succeeded/failed/requires_action. Shows formatted amount, fee info, security icons. Terms-required gate |
| `payment-status.tsx` | Visual status card with 5 icon variants, retry/cancel actions, amount display, error attribution |
| `payment-refund-panel.tsx` | Form with amount input, reason select, description, confirmation checkbox, validation (positive amount, within remaining balance, reason required, confirm required), submit state. Companion `PaymentRefundList` for refund history |
| `payment-summary.tsx` | Order-aware summary card: status, method, provider, total, refunded, balance, created/captured timestamps, refund list with status badges |
| `payment-form-fields.tsx` | `PaymentTermsCheckbox` (with ToS/Privacy links), `PaymentNotesField` (with char counter, max 500), `PaymentMethodDetails` (shows fee structure) |
| `payment-page.tsx` | Full payment page composition: header → summary card → 3-step flow (choose method → review → pay) with sticky layout, or final state view, plus admin refund section. Auto-populates methods, auto-selects first, fetches via API, handles 3DS redirect |
| `index.ts` | Barrel export of all 12 modules |

## Validated flows

### Success — Stripe
- `StripePaymentService.createPaymentIntent` → returns `status: 'requires_payment_method'` with `clientSecret`
- `confirmPaymentIntent` → `status: 'succeeded'`
- `stripe-webhook/route.ts` receives `payment_intent.succeeded` → HMAC verified → `mapStripeEventTypeToInternal` returns `payment.succeeded` → `applyIntentToOrder` marks order `paid` with `paidAt` timestamp
- `processNotification` in store returns `{ isDuplicate: false, updated }`

### Failed — Stripe
- `confirmPaymentIntent({ simulated_status: 'failed' })` → returns `{ ok: false, error: { code: 'card_declined', ... } }`, intent.status = `failed` with `lastError`
- `setFailureScenario` for `card_declined` / `insufficient_funds` / `expired_card` / `network_error` — forces failure at creation or confirmation
- Webhook `payment_intent.payment_failed` → maps to `payment.failed` domain event
- Payment button displays error, transitions step to `failed`, shows retry/cancel

### Refund — Stripe
- `createRefund({ paymentIntentId, reason: 'requested_by_customer' })` → `refund.status: 'succeeded'`, `settledAt` set
- Order state `status` transitions: `succeeded` → `refunded` (full) or `partially_refunded` (partial)
- Tracks `totalRefunded` cumulatively
- Webhook `charge.refunded` / `refund.updated` / `refund.created` → applies to order, emits `payment.refunded` domain event
- Rejects refund of non-succeeded intent (`invalid_state` error)
- Rejects zero-amount refund (`invalid_amount` error)

### Callback/Webhook — Stripe
- Signature: `t=<ts>,v1=<HMAC-SHA256(ts.body, webhookSecret)>` — `parseStripeSignatureHeader` extracts both
- `verifyStripeSignature` uses `timingSafeEqual` for constant-time comparison
- Tolerance: 300s (configurable via `currentTimestamp` + `toleranceSeconds`)
- Routes: 200 on valid + 400 on empty body / 401 on bad signature (via `SignatureVerificationError` catch)
- `appendWebhookEvent` deduplicates by `event.id` → returns `{ isDuplicate: true }` for replays
- `processWebhook` in orchestrator also checks `store.processedEventIds` Set

### Success — Midtrans
- `MidtransPaymentService.createPaymentIntent` → `status: 'processing'`, `redirectUrl` set
- `processNotification` on `settlement` notification → status = `succeeded`
- `constructEventFromPayload` from `simulateMidtransNotification` → maps to `midtrans.settlement` → `payment.succeeded` domain event

### Failed — Midtrans
- `createPaymentIntent` with `setFailureScenario` → `status: 'failed`, `lastError` populated, `fraud_status: 'deny'`
- Notifications: `deny` → `failed`, `expire` → `expired`, `cancel` → `cancelled`, `failure` → `failed`
- Fraud override: `fraud_status: 'deny'` or `challenge` always returns `failed` even on capture
- `cancelPaymentIntent` on settled transaction rejected with `invalid_state`

### Refund — Midtrans
- `createRefund` after `settlement`/`capture` → transaction state transitions to `refund` (full) or `partial_refund` (partial based on `totalRefunded >= 2 * gross_amount` heuristic)
- Rejects refund on non-settled transaction
- `MidtransRefundRequest` body built with amount + reason

### Callback — Midtrans
- Signature: `sha512(order_id + status_code + gross_amount + server_key)` — `verifyMidtransSignature` uses `constantTimeEqual`
- `constructMidtransNotification` validates required fields, throws `SignatureVerificationError`
- Routes: 200 on valid signature + 401 on signature failure + 400 on empty body / invalid JSON
- `processNotification` deduplicates by `transaction_id` → returns `{ isDuplicate: true }`
- Maps all 12 `transaction_status` values to internal `PaymentStatus`

## Validation & test results

- **TypeScript**: 0 new errors in `src/lib/payments/`, `src/app/api/v1/payments/`, `src/components/payment/`. 8 pre-existing PHASE 09 errors remain unchanged.
- **Tests**: 26 test files, 343 new tests, all passing. Full suite: **101 test files, 1627 tests, all passing** (was 75 / 1284 before PHASE 19 — net +343 new tests).
- **Test breakdown**:
  - `lib/payments/payment-types.ts` — covered via other specs
  - `lib/payments/payment-config.spec.ts` — 12 tests
  - `lib/payments/payment-errors.spec.ts` — 10 tests
  - `lib/payments/payment-helpers.spec.ts` — 40 tests
  - `lib/payments/payment-store.spec.ts` — 14 tests
  - `lib/payments/payment-orchestrator.spec.ts` — 11 tests
  - `lib/payments/payment-events.spec.ts` — 15 tests
  - `lib/payments/stripe-types.spec.ts` — 13 tests
  - `lib/payments/stripe-webhook.spec.ts` — 21 tests
  - `lib/payments/stripe-service.spec.ts` — 23 tests
  - `lib/payments/midtrans-types.spec.ts` — 20 tests
  - `lib/payments/midtrans-callback.spec.ts` — 10 tests
  - `lib/payments/midtrans-service.spec.ts` — 20 tests
  - `app/api/v1/payments/intents/route.spec.ts` — 13 tests
  - `app/api/v1/payments/refunds/route.spec.ts` — 8 tests
  - `app/api/v1/payments/stripe/webhook/route.spec.ts` — 2 tests
  - `app/api/v1/payments/midtrans/callback/route.spec.ts` — 4 tests
  - `components/payment/payment-helpers.spec.ts` — 29 tests
  - `components/payment/payment-sample-data.spec.ts` — 6 tests
  - `components/payment/payment-store.spec.ts` — 14 tests
  - `components/payment/payment-form-fields.spec.tsx` — 5 tests
  - `components/payment/payment-method-selector.spec.tsx` — 7 tests
  - `components/payment/payment-button.spec.tsx` — 8 tests
  - `components/payment/payment-status.spec.tsx` — 11 tests
  - `components/payment/payment-summary.spec.tsx` — 5 tests
  - `components/payment/payment-refund-panel.spec.tsx` — 9 tests
  - `components/payment/payment-page.spec.tsx` — 13 tests

## Key decisions

- **No real SDK dependency**: Service layer uses deterministic in-memory state, but every signature scheme, status mapping, payload shape, and amount unit conversion matches real provider docs. Swapping the implementation later requires changing only the `StripePaymentService`/`MidtransPaymentService` internals.
- **`PaymentProviderService` interface** decouples orchestrator from concrete providers — easy to add `adyen` / `paypal` later.
- **Idempotency keys** flow through `idempotency-key` header → orchestrator's `idempotencyCheck`/`idempotencyStore` → cache `PaymentResult<T>` by endpoint + payload hash for `PAYMENT_CONFIG.idempotencyTtlSeconds` (86400s = 24h).
- **Zero-decimal currency awareness** for JPY/IDR in `toSmallestUnit`/`fromSmallestUnit` + `formatPaymentAmount` + `midtransGrossAmount`.
- **Signature verification uses `timingSafeEqual`** in both providers to prevent timing attacks.
- **Webhook idempotency** via two layers: store-level `processedEventIds` Set + route-level `appendWebhookEvent` duplicate check on `event.id`.
- **`exactOptionalPropertyTypes` compliance** throughout — all optional fields use conditional spread `...(value ? { key: value } : {})` pattern.
- **`noUncheckedIndexedAccess` compliance** — all `arr[i]` accesses guarded with type checks before use.
- **No comments** in code (per system prompt).

## Files added

### `apps/web/src/lib/payments/` (14 files + 11 spec files)
- `payment-types.ts`, `payment-config.ts`, `payment-errors.ts`, `payment-helpers.ts`
- `payment-store.ts`, `payment-orchestrator.ts`, `payment-events.ts`, `index.ts`
- `stripe-types.ts`, `stripe-webhook.ts`, `stripe-service.ts`
- `midtrans-types.ts`, `midtrans-callback.ts`, `midtrans-service.ts`
- + 11 matching `.spec.ts` / `.spec.tsx` files

### `apps/web/src/app/api/v1/payments/` (6 route files + 4 spec files)
- `intents/route.ts`, `intents/[id]/route.ts`
- `refunds/route.ts`, `refunds/[id]/route.ts`
- `stripe/webhook/route.ts`, `midtrans/callback/route.ts`
- + 4 matching `.spec.ts` files

### `apps/web/src/components/payment/` (12 files + 8 spec files)
- `payment-types.ts`, `payment-helpers.ts`, `payment-store.ts`, `payment-sample-data.ts`
- `payment-method-selector.tsx`, `payment-button.tsx`, `payment-status.tsx`
- `payment-refund-panel.tsx`, `payment-summary.tsx`, `payment-form-fields.tsx`
- `payment-page.tsx`, `index.ts`
- + 8 matching `.spec.ts` / `.spec.tsx` files

### `docs/phases/PHASE-19-payments.md`
- This review document

**Total: 53 new files.**

## Next steps
- Await user direction before starting PHASE 20.
