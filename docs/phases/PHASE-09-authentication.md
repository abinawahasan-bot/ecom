# PHASE 09 — Authentication & Authorization

**Status:** Complete
**Scope:** End-to-end authentication and authorization for both customer and admin scopes, including API, web frontend, RBAC, and supporting infrastructure.

---

## 1. Architecture

### Backend (`apps/api`)

**Stack:** NestJS 10 + Prisma 6 + PostgreSQL + Redis 7 + jose (JWT) + Argon2id

**Auth model:**

| Scope | User model | Auth method | Session |
| --- | --- | --- | --- |
| `customer` | `customers` + `customer_identities` | Email + password (Argon2id) | 7d / 30d (rememberMe) |
| `admin` | `admin_users` | Email + password (Argon2id) + optional TOTP 2FA | 8h |

**Token strategy:**

- **Access token:** HS256 JWT, 15-minute expiry, claims include `sub`, `scope`, `roles`, `permissions`, `sid`, `iat`, `exp`, `jti`
- **Refresh token:** HS256 JWT containing opaque `jti`, stored as Redis key `refresh:{jti}` with the user/session/used flag. **Single-use rotation** with reuse detection — if a token is presented twice, the entire user's token family is revoked
- **One-time tokens (email verification, password reset, magic link):** HS256 JWT with `purpose` claim, bound to a Redis flag for single-use, TTL matches use case (24h verification, 1h reset)

**Password hashing:** Argon2id, memory 64 MiB, time cost 3, parallelism 1. `needsRehash` triggers automatic upgrade on login.

**Account lockout:** 5 consecutive failed attempts → 15-minute lock. Counter resets on successful login.

**Rate limit (Redis):** 10 attempts / 15 min per `login:email` and `forgot:email` and `verify:email`.

### RBAC

5 roles, ~60 permission codes, wildcard matching:

| Role | Permissions | Notes |
| --- | --- | --- |
| `super_admin` | `*:*` | All resources, all actions |
| `admin` | Catalog, customers, orders, payments, inventory, content, reviews, loyalty, analytics, settings, webhooks, promos (write) | All of the platform; no impersonation |
| `manager` | Catalog, customers (read), orders (read+write+fulfill), inventory (read+write), content, reviews (moderate), loyalty (read), analytics, audit (read), promos (read) | Day-to-day operations |
| `staff` | Catalog (read), customers (read), orders (read+fulfill), inventory (read), content (read), reviews (read) | Floor / warehouse staff |
| `customer` | Cart, order, wishlist, address, review, profile — all `_own` only | Self-service |

Wildcard matching: `hasPermission(['*:*'], 'orders:read') === true`, `hasPermission(['orders:*'], 'orders:read') === true`.

### Frontend (`apps/web`)

**Stack:** Next.js 15 (App Router) + React 19 + TanStack Query v5 + react-hook-form + Zod + Tailwind CSS 3

**Routing (auth-related):**

- `/login` — sign in
- `/signup` — create account
- `/forgot-password` — request reset
- `/reset-password?token=…` — choose new password
- `/verify-email?token=…` — verify email
- `/verify-email/resend` — request new verification
- `/account` — authenticated home (change password, sign out)

**Middleware:** Edge-runtime route protection — redirects unauthenticated users from protected paths to `/login?callbackUrl=…` and authenticated users away from auth pages to `/account`.

**Session:** `SessionProvider` (React context) wraps a TanStack Query `useQuery` for `/auth/me`. Cookies are set client-side from API response (non-HttpOnly for now; production migration to HttpOnly would be a follow-up — see §4).

---

## 2. Files

### Backend (new in this phase)

```
apps/api/src/
├── common/
│   ├── auth/
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── guards/
│   │   │   ├── admin-jwt-auth.guard.ts
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── refresh-auth.guard.ts
│   │   ├── interfaces/
│   │   │   └── auth.interface.ts
│   │   ├── strategies/
│   │   │   ├── admin-jwt.strategy.ts
│   │   │   ├── jwt.strategy.ts
│   │   │   └── refresh.strategy.ts
│   │   ├── token.service.ts          (refactored — bug fixes)
│   │   └── token.service.spec.ts     (new)
│   ├── crypto/
│   │   ├── argon2.service.ts
│   │   └── crypto.module.ts
│   ├── filters/
│   │   └── http-exception.filter.ts
│   ├── interceptors/
│   │   └── logging.interceptor.ts
│   ├── pipes/
│   │   └── zod-validation.pipe.ts
│   └── prisma/
│       ├── prisma.module.ts
│       └── prisma.service.ts
├── modules/
│   ├── admin-auth/
│   │   ├── admin-auth.controller.ts
│   │   ├── admin-auth.module.ts
│   │   ├── admin-auth.service.ts
│   │   └── dto/
│   │       └── admin-auth.dto.ts
│   ├── audit/
│   │   ├── audit.module.ts
│   │   └── audit.service.ts
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts            (refactored)
│   │   ├── auth.service.spec.ts       (new)
│   │   ├── dto/
│   │   │   └── auth.dto.ts
│   │   └── errors/
│   │       └── auth.errors.ts
│   ├── notification/
│   │   ├── notification.module.ts
│   │   ├── notification.service.ts
│   │   └── providers/
│   │       └── email.provider.ts
│   └── rbac/
│       ├── decorators/
│       │   ├── require-permissions.decorator.ts
│       │   └── roles.decorator.ts
│       ├── guards/
│       │   ├── permissions.guard.ts
│       │   └── roles.guard.ts
│       ├── permissions.ts
│       ├── rbac.module.ts
│       ├── rbac.service.ts
│       ├── rbac.service.spec.ts       (new)
│       └── role-permissions.ts
└── app.module.ts                      (rewired)
```

### Frontend (new in this phase)

```
apps/web/
├── next.config.mjs
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── vitest.setup.ts
└── src/
    ├── app/
    │   ├── account/page.tsx
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── (member)/
    │       ├── forgot-password/page.tsx
    │       ├── login/page.tsx
    │       ├── reset-password/page.tsx
    │       ├── signup/page.tsx
    │       └── verify-email/
    │           ├── page.tsx
    │           └── resend/page.tsx
    ├── components/
    │   ├── auth/
    │   │   ├── change-password-form.tsx
    │   │   ├── forgot-password-form.tsx
    │   │   ├── login-form.tsx
    │   │   ├── register-form.tsx
    │   │   ├── resend-verification-form.tsx
    │   │   ├── reset-password-form.tsx
    │   │   └── verify-email-content.tsx
    │   ├── providers.tsx
    │   ├── toast.tsx
    │   └── ui/
    │       ├── alert.tsx
    │       ├── button.tsx
    │       └── input.tsx
    ├── lib/
    │   ├── api-client.ts
    │   └── auth/
    │       ├── api.ts
    │       ├── schemas.ts
    │       ├── schemas.spec.ts
    │       └── use-auth.tsx
    └── middleware.ts
```

### Database / migrations (new in this phase)

```
prisma/migrations/manual/
├── 04_admin_auth_columns.sql
└── 05_audit_notification_updates.sql
```

`schema.prisma` updates: `AdminUser` (passwordHash, failedAttempts, lockedUntil, twoFactorSecret, twoFactorBackupCodes), `Session` (adminUserId, revokedAt), `Notification` (adminUserId, subject, provider, providerMessageId).

---

## 3. Endpoints

### Customer auth (`/v1/auth`)

| Method | Path | Auth | Throttle | Notes |
| --- | --- | --- | --- | --- |
| POST | `/register` | public | 5/min | Creates customer + identity, issues tokens, sends verification |
| POST | `/login` | public | 10/min | Issues tokens; on failure increments `failedAttempts` and rate-limit counter |
| POST | `/refresh` | public | 30/min | Rotates refresh token; reuse triggers family revocation |
| POST | `/logout` | JWT | — | Revokes the supplied refresh token; `logoutAll` revokes all user tokens |
| POST | `/forgot-password` | public | 3/min | Always returns 202; sends email only if account exists |
| POST | `/reset-password` | public | 5/min | Verifies one-time token, updates hash, revokes all sessions |
| POST | `/verify-email` | public | — | Marks email as verified |
| POST | `/resend-verification` | public | 3/min | Issues new verification token |
| POST | `/change-password` | JWT | — | Requires current password; revokes all other sessions |
| GET | `/me` | JWT | — | Returns current user profile |

### Admin auth (`/v1/admin/auth`)

| Method | Path | Auth | Throttle | Notes |
| --- | --- | --- | --- | --- |
| POST | `/login` | public | 5/min | Optional TOTP code field |
| POST | `/logout` | admin JWT | — | Revokes refresh token + all admin tokens |
| GET | `/me` | admin JWT | — | Returns current admin profile |

2FA flow uses `enable2fa` / `confirm2fa` / `disable2fa` on the service layer — controller routes will be added in PHASE 10 (admin panel).

---

## 4. Known follow-ups (not blocking, deferred to later phases)

1. **HttpOnly cookies for refresh tokens.** The frontend currently stores tokens in non-HttpOnly cookies so client-side `useSession` can read them. Migrating to HttpOnly requires a server-side session bootstrap (server action or route handler that reads the cookie and proxies `/auth/me`). Targeted for PHASE 11 (customer-facing polish).
2. **Password breach check.** Argon2id with a strong complexity policy is in place, but a breach-list check (Have I Been Pwned API via k-anonymity) is a worthwhile defense-in-depth. Will be added when the third-party integrations phase begins.
3. **Magic link / OAuth providers.** The `OneTimeTokenPayload.purpose` already supports `magic_link`; an OAuth provider (Google, Apple) can be added to `customer_identities.provider` with the existing model. Defer until product priorities confirm.
4. **Email provider wiring.** Only the `log` provider is fully implemented. `ses`, `sendgrid`, and `resend` factory functions exist but throw "not configured" with a clear error. These will be implemented in PHASE 12 (Infrastructure & Integrations).
5. **i18n for error messages.** Errors are currently English-only. `nestjs-i18n` was considered but deferred to keep PHASE 09 focused. Add when first non-English locale launches.

---

## 5. Security review checklist

- [x] Argon2id (memory-hard), not bcrypt
- [x] Random 32-byte `jti` for refresh tokens
- [x] Refresh token rotation with reuse detection (family revocation)
- [x] One-time tokens bound to `purpose` claim
- [x] Access tokens include `sid` (session id) for revocation at session level
- [x] Account lockout (5 attempts / 15 min) at DB level, not just Redis
- [x] Rate limiting at controller (Throttler) and service (Redis) levels
- [x] `timingSafeEqual` for any string comparisons
- [x] `Set-Cookie` with `SameSite=Lax`, `Secure` on HTTPS
- [x] CSP-style security headers via `next.config.mjs` (HSTS, X-Frame-Options, Permissions-Policy, etc.)
- [x] No PII logged
- [x] Password minimum 12 chars with upper/lower/digit/special
- [x] HSTS preload
- [x] Audit log for all auth events
- [x] No "find by email then 404" timing oracle — always runs Argon2 verify on missing customer
- [x] RBAC enforced at guard level (`@Roles`, `@RequirePermissions`)
- [x] Prisma parameterized queries (no string concatenation)

---

## 6. Test coverage

- `token.service.spec.ts` — 7 tests (issue, rotate, reuse detection, one-time purpose binding, expiration, per-session revocation)
- `rbac.service.spec.ts` — 12 tests (wildcard, exact, resource-wildcard, multi-role, customer scope restriction, edge cases)
- `auth.service.spec.ts` — 9 tests (register, duplicate email, login happy path, wrong password, unknown email timing parity, rate limit, lockout, suspended account, password reset, change password)
- `schemas.spec.ts` (web) — 8 tests (password rules, email normalization, password match, token required, new ≠ current)

All tests use Vitest. CI workflow will run `pnpm test` per package.

---

## 7. PHASE 10 options (awaiting direction)

- **Component Library (Web)** — Build the full Tailwind component library (Card, Dialog, Drawer, Combobox, DatePicker, Tabs, Toast variants, etc.) so PHASE 11 (catalog) and beyond have a solid foundation.
- **Admin Panel Bootstrap** — Build the admin Next.js app (apps/admin exists but is empty) with the same auth integration + a shell layout.
- **Infrastructure as Code** — Terraform / Pulumi for AWS (ECS, RDS, ElastiCache, S3, CloudFront, SES, etc.).
- **CI/CD Pipeline** — GitHub Actions for lint, typecheck, test, build, deploy.

Recommend **Component Library** as the next phase to unblock PHASE 11 (Catalog & Search).
