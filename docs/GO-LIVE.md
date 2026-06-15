# MERIDIAN — Go-Live Checklist (PHASE 46)

This document is the final checklist before opening the storefront to real customers. Every item must be **DONE** before go-live. Items marked **(P0)** are revenue-impacting and must be completed in the staging environment first.

## Table of contents

- [A. Pre-launch (1 week before)](#a-pre-launch-1-week-before)
- [B. Launch day (T-0)](#b-launch-day-t-0)
- [C. Post-launch (first 24 hours)](#c-post-launch-first-24-hours)
- [D. Post-launch (first 7 days)](#d-post-launch-first-7-days)
- [E. Sign-off](#e-sign-off)

---

## A. Pre-launch (1 week before)

### A.1 Infrastructure

- [ ] **(P0)** Production environment provisioned (Vercel / Docker / K8s / Cloud)
- [ ] **(P0)** Database provisioned with automated backups enabled (daily, 30-day retention)
- [ ] **(P0)** Point-in-time recovery (PITR) enabled on database
- [ ] **(P0)** Database connection uses TLS (`sslmode=require`)
- [ ] **(P0)** Redis is using TLS (`rediss://`)
- [ ] **(P0)** S3 / object storage bucket created with versioning + lifecycle policy
- [ ] **(P0)** All secrets generated with `openssl rand -hex 32` and stored in vault
- [ ] **(P0)** No secrets committed to git (`git secrets --scan` clean)
- [ ] **(P0)** CDN configured (CloudFront, Cloudflare, or Vercel Edge)
- [ ] **(P0)** TLS certificate installed (Let's Encrypt or commercial)
- [ ] **(P0)** TLS configuration rated A+ on [SSL Labs](https://www.ssllabs.com/ssltest/)
- [ ] **(P0)** HSTS header `max-age=63072000; includeSubDomains; preload` present
- [ ] **(P0)** CSP header configured and tested
- [ ] DDoS protection enabled (Cloudflare, AWS Shield, or GCP Armor)
- [ ] Auto-scaling configured (2-20 instances based on CPU/memory)
- [ ] Health check endpoint `/api/health` returns 200 with all services `ok`

### A.2 Application

- [ ] **(P0)** Latest code deployed to staging; runs `pnpm run build` with zero errors
- [ ] **(P0)** All 3,664+ tests pass in CI
- [ ] **(P0)** Database migration applied to staging; seed data is loaded
- [ ] **(P0)** Lighthouse score ≥ 90 (Performance, Accessibility, Best Practices, SEO)
- [ ] **(P0)** Core Web Vitals pass: LCP < 2.5s, INP < 200ms, CLS < 0.1
- [ ] **(P0)** Browser compatibility verified: Chrome, Safari, Firefox, Edge (latest 2 versions each)
- [ ] **(P0)** Mobile responsive at 360px, 768px, 1024px, 1440px, 1920px
- [ ] **(P0)** All admin pages functional (8 modules: analytics, orders, products, customers, inventory, reports, finance, settings)
- [ ] **(P0)** Checkout flow tested end-to-end with Stripe test cards
- [ ] **(P0)** Order confirmation email lands in inbox (not spam)
- [ ] **(P0)** Refund flow works
- [ ] **(P0)** Webhook signature verification works (Stripe + Midtrans)
- [ ] **(P0)** Idempotency keys honored on order creation
- [ ] **(P0)** Rate limiting returns 429 after threshold
- [ ] **(P0)** CSRF protection blocks cross-origin POST without token
- [ ] **(P0)** XSS payloads sanitized in product names, descriptions, reviews
- [ ] **(P0)** SQL injection blocked (Prisma parameterized queries)
- [ ] **(P0)** File upload rejects files > 10MB and non-allowed MIME types
- [ ] **(P0)** Password hashing uses argon2 (not SHA-256 — see security note below)
- [ ] **(P0)** Session cookies: `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`
- [ ] **(P0)** JWT secrets rotated from demo to production
- [ ] **(P0)** CORS configured to allow only production domain
- [ ] Error pages (404, 500) styled and helpful
- [ ] `robots.txt` and `sitemap.xml` accessible and correct
- [ ] Structured data (JSON-LD) validates on Google Rich Results Test
- [ ] Open Graph + Twitter Card meta tags present
- [ ] favicon, apple-touch-icon, manifest.json present
- [ ] PWA installable (if PWA features enabled)

> **Security note**: The seed script in this repository uses **SHA-256 for password hashing** because it runs in any Node.js environment without native dependencies. **In production, the application must use argon2id or bcrypt with a cost factor of ≥ 12**. Replace `hashPassword` in `apps/web/src/lib/adapters/auth.ts` (or your upstream identity service) with a real implementation before going live. Demo accounts should be deleted or rotated immediately after seed.

### A.3 Data

- [ ] **(P0)** All products loaded with images, prices, stock levels
- [ ] **(P0)** All categories and collections populated
- [ ] **(P0)** Tax rates configured for all shipping destinations
- [ ] **(P0)** Shipping zones and methods configured
- [ ] **(P0)** Payment methods configured (Stripe live keys)
- [ ] **(P0)** Email templates reviewed and approved by marketing/legal
- [ ] Demo seed accounts deleted (`DELETE FROM users WHERE email LIKE '%@meridian.test'`)
- [ ] All "Lorem ipsum" content replaced
- [ ] All placeholder images replaced with real product photography
- [ ] Privacy policy, Terms of Service, Returns policy, Accessibility statement published
- [ ] Cookie consent banner configured with real cookie list
- [ ] GDPR / CCPA data subject request workflow tested
- [ ] Inventory sync with ERP (if applicable)

### A.4 Integrations

- [ ] **(P0)** Stripe live webhook endpoint configured: `https://meridian.example/api/v1/payments/stripe/webhook`
- [ ] **(P0)** Stripe live webhook secret matches `STRIPE_WEBHOOK_SECRET`
- [ ] **(P0)** Stripe live API key matches `STRIPE_SECRET_KEY`
- [ ] **(P0)** Midtrans / PayPal / alternative payment providers configured
- [ ] **(P0)** TaxJar / Stripe Tax API key configured
- [ ] **(P0)** Shipping provider (EasyPost / ShipEngine) API key configured
- [ ] **(P0)** Email provider (Resend / Postmark / SES) verified sending domain
- [ ] **(P0)** DMARC record published: `v=DMARC1; p=reject; rua=mailto:dmarc@meridian.example`
- [ ] **(P0)** SPF record published
- [ ] **(P0)** DKIM record published
- [ ] Analytics: GA4 / Plausible / PostHog configured
- [ ] Sentry project created and DSN set
- [ ] Social login (Google, Apple) OAuth credentials configured
- [ ] Customer support platform (Intercom, Zendesk) integrated

### A.5 Operational readiness

- [ ] On-call rotation defined (PagerDuty / Opsgenie)
- [ ] Runbook written (see `docs/OPERATIONS.md`)
- [ ] Incident response plan documented
- [ ] Escalation contacts list (engineering, legal, marketing, leadership)
- [ ] Status page configured (status.meridian.example — Instatus / Better Uptime)
- [ ] Backup restoration tested within last 30 days
- [ ] Disaster recovery plan documented; RPO ≤ 1 hour, RTO ≤ 4 hours
- [ ] Penetration test completed and findings remediated (or scheduled for first sprint)
- [ ] Vulnerability scan clean (no Critical, no High)
- [ ] Dependency audit: `pnpm audit` shows no Critical vulnerabilities
- [ ] SBOM generated and stored (CycloneDX or SPDX)
- [ ] Load test completed; p99 latency < 500ms at 10x expected traffic
- [ ] Capacity plan documented
- [ ] Cost projection signed off by finance

### A.6 Marketing & legal

- [ ] Domain DNS A/CNAME records pointing to production
- [ ] `www` redirects to apex (or vice versa) — 301 redirect
- [ ] HTTPS redirect from HTTP — 301 redirect
- [ ] Google Search Console verified
- [ ] Bing Webmaster Tools verified
- [ ] Google Analytics 4 connected
- [ ] Google Tag Manager container published
- [ ] Facebook Pixel installed (if running ads)
- [ ] TikTok Pixel installed (if running ads)
- [ ] Schema.org Organization markup on homepage
- [ ] Social media profiles linked from footer
- [ ] Email capture form tested (newsletter signup)
- [ ] Abandoned cart email flow tested
- [ ] Welcome email flow tested
- [ ] Order confirmation email tested
- [ ] Shipping confirmation email tested
- [ ] Refund confirmation email tested
- [ ] Password reset email tested
- [ ] All automated emails rendered correctly on Gmail, Outlook, Apple Mail, mobile

### A.7 Stakeholder sign-off

- [ ] Product owner sign-off (feature completeness)
- [ ] Engineering lead sign-off (architecture, performance, security)
- [ ] Design lead sign-off (visual QA, accessibility)
- [ ] Marketing lead sign-off (copy, SEO, analytics)
- [ ] Legal counsel sign-off (terms, privacy, compliance)
- [ ] Finance sign-off (payment flow, tax, refunds)
- [ ] Customer support sign-off (runbook, escalation paths)
- [ ] Executive sponsor sign-off

---

## B. Launch day (T-0)

### B.1 Final verification (T-2 hours)

- [ ] All CI checks green on `main` branch
- [ ] Latest commit deployed to production
- [ ] `/api/health` returns 200 with all checks `ok`
- [ ] `/`, `/products`, `/cart`, `/checkout`, `/login` return 200
- [ ] Sitemap and robots.txt accessible
- [ ] Test checkout with live Stripe test card succeeds
- [ ] Test email arrives within 30 seconds
- [ ] Test order appears in admin
- [ ] Test product upload appears on storefront
- [ ] Real production secrets in env (not dev/demo)
- [ ] No `console.log` of sensitive data
- [ ] Database query time p99 < 100ms
- [ ] CDN cache configured
- [ ] WAF rules enabled
- [ ] Rate limiting active

### B.2 Cutover (T-0)

- [ ] DNS TTL reduced to 300 seconds (5 min) at least 24h before cutover
- [ ] Database migration applied (if any pending) — coordinate with team
- [ ] Seed data purged
- [ ] Point DNS to production (if not already)
- [ ] Verify DNS propagation: `dig meridian.example` and `nslookup meridian.example`
- [ ] Verify HTTPS works on apex and `www`
- [ ] Verify HSTS preload submission
- [ ] Verify CSP doesn't break any third-party integrations
- [ ] Smoke test full purchase flow with real card (small amount, refund immediately)
- [ ] Verify Sentry receives test error
- [ ] Verify analytics receives test event
- [ ] Verify uptime monitor is recording 100% uptime

### B.3 Communication (T+0)

- [ ] Status page updated: "All systems operational"
- [ ] Internal Slack #launch channel notified
- [ ] Customer support team briefed
- [ ] Marketing team notified to begin campaigns
- [ ] Social media announcement ready (but not yet posted)

---

## C. Post-launch (first 24 hours)

### Hour 0-2: Active monitoring

- [ ] Engineering team on standby (war room open)
- [ ] Sentry error rate monitored; alert on > 0.1% of requests
- [ ] Latency p99 monitored; alert on > 1s
- [ ] Database connection pool monitored; alert on > 80% utilization
- [ ] Redis memory monitored
- [ ] Uptime monitor: alert on any 5xx
- [ ] Checkout conversion monitored
- [ ] Real-time orders reviewed every 15 minutes
- [ ] Customer support tickets reviewed every 30 minutes
- [ ] Social media monitored for issues

### Hour 2-12: Stabilization

- [ ] No critical (P0) incidents open
- [ ] Order volume matches projection
- [ ] All emails deliver successfully
- [ ] All payments process successfully
- [ ] No data integrity issues
- [ ] Performance metrics within SLA
- [ ] No security alerts from WAF
- [ ] Backup completed successfully

### Hour 12-24: Health check

- [ ] Total uptime: 100%
- [ ] Total orders: matches projection
- [ ] Conversion rate: matches projection
- [ ] Average order value: matches projection
- [ ] Customer satisfaction (CSAT): surveyed
- [ ] Top issues triaged
- [ ] Hotfix pipeline ready

---

## D. Post-launch (first 7 days)

### Day 1-2: Optimize

- [ ] Review analytics: top pages, drop-off points
- [ ] Review Sentry: top errors, slow operations
- [ ] Review customer feedback: tickets, social media, reviews
- [ ] Apply hotfixes for any P1 issues
- [ ] Performance optimization (if Lighthouse < 90 in any category)
- [ ] Update runbooks based on real incidents

### Day 3-7: Harden

- [ ] Penetration test executed
- [ ] Load test at 2x projected peak
- [ ] Database backup restoration tested
- [ ] Disaster recovery drill (DR runbook)
- [ ] Capacity planning validated
- [ ] On-call rotation transition to BAU
- [ ] Post-launch retrospective scheduled
- [ ] Roadmap updated based on launch learnings
- [ ] Thank-you email sent to early customers
- [ ] Marketing campaigns launched

---

## E. Sign-off

| Role | Name | Sign-off date | Notes |
| --- | --- | --- | --- |
| Product owner | | | |
| Engineering lead | | | |
| Design lead | | | |
| Marketing lead | | | |
| Legal counsel | | | |
| Finance | | | |
| Customer support | | | |
| Executive sponsor | | | |

---

## Rollback plan

If a critical issue is discovered within the first 4 hours post-launch:

1. **Immediately**:
   - Page on-call engineering
   - Notify executive sponsor
   - Update status page: "Investigating issue"
   - Activate incident response

2. **Within 30 minutes**:
   - Identify root cause
   - Decide: hotfix or rollback
   - If rollback: trigger rollback procedure (see `DEPLOYMENT.md` §10)
   - If hotfix: deploy fix via CI

3. **Within 2 hours**:
   - Verify fix deployed
   - Verify all systems healthy
   - Update status page: "Resolved"
   - Post-incident review scheduled within 48 hours

4. **Customer communication**:
   - Affected customers notified by email within 24 hours
   - Refunds/credits issued as appropriate
   - Postmortem published publicly within 7 days (if user-impacting)

---

**Launch is green when all of A is DONE, B is GREEN, and C is CLEAN.**

**Sign-off requires the executive sponsor's name on this document.**
