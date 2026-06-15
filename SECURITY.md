# Security Policy

## Supported versions

| Version | Supported          |
| ------- | ------------------ |
| main    | ✅                 |
| < main  | ❌                 |

## Reporting a vulnerability

Email **security@ecom.example** with:
- A clear description of the issue and its impact.
- Steps to reproduce, including proof-of-concept code where possible.
- The affected component, route, or endpoint.

We acknowledge reports within 24 hours and aim to ship a fix within 7 days for critical issues. We follow coordinated disclosure: please give us a reasonable window before public disclosure.

## Security posture

- **Transport**: TLS 1.3, HSTS preload, OCSP stapling.
- **Headers**: CSP with nonce-based scripts, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy.
- **Authentication**: HttpOnly + Secure + SameSite=Lax cookies, rotating refresh tokens, short access TTL, MFA-ready.
- **PII**: column-level encryption at rest, row-level access policies in PostgreSQL.
- **Secrets**: stored in HashiCorp Vault / AWS Secrets Manager; rotated quarterly.
- **WAF**: Cloudflare WAF managed rules + custom rules for `/api/*` and `/admin/*`.
- **Abuse**: per-IP+route+user rate limiting, CAPTCHA on auth & checkout.
- **Audit**: every PII write emits an `audit_log` row.
- **Supply chain**: lockfile-pinned, `pnpm audit` in CI, Dependabot auto-PRs, signed container images.

## Threat model

We explicitly defend against:
- Credential stuffing and brute force
- Card-testing fraud
- Inventory exhaustion (sneaker drops)
- Scraping and price intelligence
- Account takeover via session hijacking
- Supply chain compromise (dependency confusion, malicious packages)
- Insider threat (least-privilege, audit trail, vault-backed secrets)

## Payment security

- All card data is tokenized by Stripe / PayPal / Midtrans; the platform never touches PAN/CVV.
- The app is treated as PCI-DSS SAQ A scope.
- Webhook signatures are verified on every inbound event.
- Idempotency keys prevent duplicate captures on retry.

## Bug bounty

We do not currently run a public bug bounty. Reports received via security@ecom.example are eligible for recognition and reward at our discretion.
