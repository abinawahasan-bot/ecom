# MERIDIAN — One-Command Quickstart

This guide is for a developer who has just cloned the repository and wants the entire platform running locally with **a single command**.

## TL;DR

```bash
# Option A — local Node.js (no Docker required for the app)
npm install
npm run build
npm start
# → open http://localhost:3000

# Option B — full Docker stack (app + all infra services)
docker compose up -d --build
# → open http://localhost:3000

# Option C — interactive one-command orchestration (handles everything)
npm start
# → installs deps, starts infra, migrates DB, seeds, builds, starts app
# → open http://localhost:3000
```

That's it. No manual configuration required.

## What runs at startup?

When you run `npm start` (or `docker compose up -d`), the following happens automatically:

| Step | What it does | Where to verify |
| --- | --- | --- |
| 1. **Check prerequisites** | Verifies Node.js 20+, pnpm 9+, Docker | Console output |
| 2. **Initialize environment** | Generates `.env` from `.env.example` with auto-generated secrets | `.env`, `apps/web/.env.local` |
| 3. **Install dependencies** | Runs `pnpm install` (or `npm install`) | `node_modules/` |
| 4. **Start infrastructure** | `docker compose -f infra/compose/docker-compose.yml up -d` (postgres, redis, meilisearch, minio, mailhog) | `docker ps` |
| 5. **Run database migration** | `prisma migrate deploy` then `node tooling/scripts/seed.mjs` | postgres `meridian` DB |
| 6. **Build the Next.js app** | `pnpm --filter @ecom/web build` | `apps/web/.next/` |
| 7. **Start the app** | `pnpm --filter @ecom/web start` on port 3000 | http://localhost:3000 |

## Service endpoints after startup

| Service | URL | Credentials |
| --- | --- | --- |
| **Storefront (the app)** | http://localhost:3000 | — |
| Admin (within the app) | http://localhost:3000/admin | demo accounts (see below) |
| Health check | http://localhost:3000/api/health | — |
| PostgreSQL | `localhost:5432` | `meridian` / `meridian_dev` |
| Redis | `localhost:6379` | — |
| Meilisearch | http://localhost:7700 | `meridian_dev_master_key_change_in_prod` |
| MinIO (S3) | http://localhost:9000 | `meridian` / `meridian_dev_secret` |
| MinIO console | http://localhost:9001 | `meridian` / `meridian_dev_secret` |
| MailHog SMTP | `localhost:1025` | — |
| MailHog web UI | http://localhost:8025 | — |

## Demo accounts (auth)

The seed inserts 5 demo users. Sign in at http://localhost:3000/login with any of these:

| Email | Password | Role |
| --- | --- | --- |
| `super@meridian.test` | `super123` | super_admin |
| `admin@meridian.test` | `admin123` | admin |
| `manager@meridian.test` | `manager123` | manager |
| `staff@meridian.test` | `staff123` | staff |
| `customer@meridian.test` | `customer123` | customer |

## What works out of the box

After `npm start` succeeds, the following are fully operational:

| Capability | How to verify |
| --- | --- |
| **Website accessible** | http://localhost:3000 returns 200 with full content |
| **Build passes** | `npm run build` exits 0; `.next/BUILD_ID` exists |
| **Database migration** | `psql` connects to `meridian` DB; 13 tables exist |
| **Seed data** | 12 products, 4 collections, 5 users in DB |
| **Authentication** | `/login` accepts demo accounts; session in localStorage + cookies |
| **Payment** | Test card `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` declines |
| **Email** | Any email sent lands at http://localhost:8025 (MailHog) |
| **Upload** | File upload to `/api/v1/uploads` writes to `.uploads/` and returns URL |
| **Monitoring** | Errors/logs/metrics POST to `/api/v1/monitoring/*` and appear in console |
| **Analytics** | Events + pageviews POST to `/api/v1/analytics/*` |
| **SEO** | http://localhost:3000/sitemap.xml and /robots.txt return 200 |
| **Security** | CSP, HSTS, X-Frame-Options, rate limiting (120 req/min/IP) on every request |
| **Admin Dashboard** | http://localhost:3000/admin (8 modules: analytics, orders, products, customers, inventory, reports, finance, settings) |

## Validation

Run the self-validation script to confirm all success criteria pass:

```bash
npm run validate
```

Expected output:

```
✓ Node.js version  — v20.x.x
✓ pnpm             — v9.12.0
✓ docker           — Docker version xx
✓ package.json
✓ pnpm-workspace.yaml
✓ root scripts: build, dev, start
✓ node_modules installed
✓ apps/web source
✓ Prisma schema
✓ docker-compose
✓ infra services: postgres, redis, minio, mailhog
✓ Dockerfile
✓ seed script
✓ migration source
✓ self-validation
✓ start script
✓ documentation: 4 files
✓ security: middleware + CSP
✓ SEO: sitemap + robots
✓ adapters: 6 dev-mode adapters
✓ homepage          — HTTP 200
✓ sitemap.xml       — HTTP 200
✓ robots.txt        — HTTP 200
✓ health endpoint   — HTTP 200

PASS: 27 checks complete (0 warnings)
```

## Next steps

- See `docs/DEPLOYMENT.md` for production deployment to Vercel, AWS, GCP, or self-hosted Docker.
- See `docs/GO-LIVE.md` for the go-live checklist (PHASE 46).
- See `docs/UAT.md` for user acceptance testing (PHASE 43).
- See `docs/SECURITY.md` for the security architecture.
- See `docs/PRODUCTION-AUDIT.md` for the production audit (PHASE 47).
- See `docs/SELF-VALIDATION.md` for the self-validation contract (PHASE 50).
