# MERIDIAN — Production Deployment Guide

This document describes how to deploy the MERIDIAN ecommerce platform to production. It covers the five supported deployment targets: Vercel (recommended for the Next.js app), AWS (full self-hosted), GCP, self-hosted Docker, and bare-metal Kubernetes.

## Table of contents

1. [Architecture overview](#1-architecture-overview)
2. [Pre-deployment checklist](#2-pre-deployment-checklist)
3. [Environment variables](#3-environment-variables)
4. [Option A — Vercel + managed services](#4-option-a--vercel--managed-services-recommended)
5. [Option B — Self-hosted Docker Compose](#5-option-b--self-hosted-docker-compose)
6. [Option C — Kubernetes](#6-option-c--kubernetes)
7. [Option D — AWS (ECS Fargate)](#7-option-d--aws-ecs-fargate)
8. [Option E — GCP (Cloud Run)](#8-option-e--gcp-cloud-run)
9. [Post-deployment verification](#9-post-deployment-verification)
10. [Rollback procedures](#10-rollback-procedures)
11. [Monitoring and alerting setup](#11-monitoring-and-alerting-setup)

---

## 1. Architecture overview

```
                          ┌──────────────────┐
                          │   Cloudflare /   │
                          │   CDN + WAF +    │
                          │   DDoS shield    │
                          └────────┬─────────┘
                                   │
                          ┌────────▼─────────┐
                          │   Load Balancer  │
                          │   (NLB / ALB)    │
                          └────────┬─────────┘
                                   │
                ┌──────────────────┼──────────────────┐
                │                  │                  │
        ┌───────▼───────┐  ┌───────▼───────┐  ┌───────▼───────┐
        │  Web (Next)   │  │  Web (Next)   │  │  Web (Next)   │
        │  pod 1        │  │  pod 2        │  │  pod 3        │
        └───────┬───────┘  └───────┬───────┘  └───────┬───────┘
                │                  │                  │
                └──────────────────┼──────────────────┘
                                   │
        ┌─────────────┬────────────┼────────────┬─────────────┐
        │             │            │            │             │
   ┌────▼────┐   ┌────▼────┐  ┌────▼────┐  ┌────▼────┐   ┌────▼────┐
   │Postgres │   │  Redis  │  │Meilisearch│ │   S3    │   │  SMTP   │
   │ (RDS)   │   │(MemoryDB)│ │  (or ES) │  │  /R2   │   │(Resend) │
   └─────────┘   └─────────┘  └──────────┘  └────────┘   └─────────┘
```

**Components**

| Service | Provider (managed) | Self-hosted alternative | Purpose |
| --- | --- | --- | --- |
| **Next.js web** | Vercel, AWS Fargate, GCP Cloud Run, Fly.io | Docker container | App |
| **Postgres** | AWS RDS, GCP Cloud SQL, Neon, Supabase | postgres:16 container | Primary DB |
| **Redis** | AWS ElastiCache, GCP Memorystore, Upstash | redis:7 container | Cache, sessions, rate limit |
| **Meilisearch** | Meilisearch Cloud | getmeili/meilisearch container | Full-text search |
| **Object storage** | AWS S3, Cloudflare R2, GCS | MinIO container | Product images, uploads |
| **Email** | Resend, Postmark, SES | SMTP relay | Transactional email |
| **Monitoring** | Sentry, DataDog, Better Stack | Self-hosted Grafana + Loki + Prometheus | Errors, logs, metrics |
| **Analytics** | Plausible, PostHog, GA4 | Self-hosted Plausible | Pageviews, events |

---

## 2. Pre-deployment checklist

- [ ] Domain registered and DNS managed
- [ ] TLS certificate provisioned (or use Cloudflare/AWS ACM)
- [ ] Database provisioned and reachable from app subnets
- [ ] Redis provisioned
- [ ] S3 bucket created with CORS configured
- [ ] SMTP provider account (Resend recommended) with verified sending domain
- [ ] Sentry project created
- [ ] Stripe account in **live** mode with webhook endpoint configured
- [ ] Midtrans / PayPal / additional payment providers (if used)
- [ ] All secrets generated via `openssl rand -hex 32` and stored in vault
- [ ] `.env.production` populated
- [ ] Backup policy configured for database
- [ ] Monitoring dashboards created
- [ ] Runbook documents written (see `docs/runbooks/`)
- [ ] Penetration test scheduled
- [ ] Legal pages published (privacy, terms, returns, accessibility)
- [ ] Cookie consent banner configured
- [ ] Tax calculation provider configured (TaxJar / Stripe Tax)
- [ ] Shipping provider configured (EasyPost / ShipEngine)

---

## 3. Environment variables

All environment variables for production. Marked **REQUIRED** must be set or the app will refuse to start.

### Core

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | **YES** | `production` |
| `NEXT_PUBLIC_SITE_URL` | **YES** | `https://meridian.example` |
| `APP_VERSION` | no | Set by CI from git tag |

### Database

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | **YES** | `postgresql://user:pass@host:5432/dbname?sslmode=require` |
| `DATABASE_POOL_SIZE` | no | Default `20` |
| `DATABASE_STATEMENT_TIMEOUT_MS` | no | Default `30000` |

### Cache & sessions

| Variable | Required | Description |
| --- | --- | --- |
| `REDIS_URL` | **YES** | `rediss://...` (TLS) |
| `REDIS_KEY_PREFIX` | no | Default `meridian:` |

### Search

| Variable | Required | Description |
| --- | --- | --- |
| `MEILISEARCH_HOST` | **YES** | `https://search.meridian.example` |
| `MEILISEARCH_API_KEY` | **YES** | API key (not master) |

### Object storage

| Variable | Required | Description |
| --- | --- | --- |
| `S3_ENDPOINT` | no | Blank for AWS; set for R2/MinIO |
| `S3_REGION` | **YES** | `us-east-1` |
| `S3_BUCKET` | **YES** | `meridian-prod` |
| `S3_ACCESS_KEY_ID` | **YES** | |
| `S3_SECRET_ACCESS_KEY` | **YES** | |
| `S3_FORCE_PATH_STYLE` | no | `false` for AWS, `true` for MinIO/R2 |

### Payment

| Variable | Required | Description |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | **YES** | `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | **YES** | `whsec_...` |
| `PAYPAL_CLIENT_ID` | no | |
| `PAYPAL_CLIENT_SECRET` | no | |
| `MIDTRANS_SERVER_KEY` | no | |
| `MIDTRANS_ENV` | no | `production` |

### Email

| Variable | Required | Description |
| --- | --- | --- |
| `RESEND_API_KEY` | **YES** | `re_...` |
| `EMAIL_FROM` | **YES** | `Meridian <orders@meridian.example>` |

### Security

| Variable | Required | Description |
| --- | --- | --- |
| `JWT_SECRET` | **YES** | 64-hex chars from `openssl rand -hex 32` |
| `SESSION_SECRET` | **YES** | 64-hex chars |
| `COOKIE_DOMAIN` | **YES** | `.meridian.example` |
| `RATE_LIMIT_DEFAULT` | no | Default `120` |
| `RATE_LIMIT_WINDOW_SECONDS` | no | Default `60` |
| `CORS_ORIGINS` | **YES** | `https://meridian.example` |
| `CSRF_TRUSTED_ORIGINS` | **YES** | same |

### Observability

| Variable | Required | Description |
| --- | --- | --- |
| `SENTRY_DSN` | **YES** | `https://...@sentry.io/...` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | no | For distributed tracing |
| `NEXT_PUBLIC_SENTRY_DSN` | no | For client-side errors |
| `NEXT_PUBLIC_GA4_ID` | no | `G-XXXXXXXXXX` |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | no | `meridian.example` |

### i18n

| Variable | Required | Description |
| --- | --- | --- |
| `DEFAULT_LOCALE` | no | `en-US` |
| `SUPPORTED_LOCALES` | no | `en-US,en-GB,de-DE,fr-FR,ja-JP` |
| `DEFAULT_CURRENCY` | no | `USD` |
| `DEFAULT_COUNTRY` | no | `US` |

---

## 4. Option A — Vercel + managed services (recommended)

**Time to deploy:** 30 minutes
**Best for:** Small-to-medium teams, fast iteration, global edge network

### Steps

1. **Create Vercel project**
   ```bash
   npm i -g vercel
   vercel link
   vercel env add DATABASE_URL production
   vercel env add REDIS_URL production
   # ... add all variables from §3
   ```

2. **Provision managed services**
   - **Database**: [Neon](https://neon.tech) — copy `DATABASE_URL`
   - **Redis**: [Upstash](https://upstash.com) — copy `REDIS_URL` (rediss://)
   - **Search**: [Meilisearch Cloud](https://meilisearch.com/cloud) — copy host + API key
   - **Storage**: [Cloudflare R2](https://cloudflare.com) or AWS S3 — create bucket, create access keys
   - **Email**: [Resend](https://resend.com) — verify domain, copy API key
   - **Monitoring**: [Sentry](https://sentry.io) — create project, copy DSN

3. **Configure DNS**
   - Add `meridian.example` CNAME to `cname.vercel-dns.com`

4. **Deploy**
   ```bash
   vercel --prod
   ```

5. **Run migrations + seed**
   ```bash
   vercel env pull .env.production
   npx prisma migrate deploy
   node tooling/scripts/seed.mjs
   ```

6. **Configure webhooks**
   - Stripe webhook → `https://meridian.example/api/v1/payments/stripe/webhook`
   - Midtrans callback → `https://meridian.example/api/v1/payments/midtrans/callback`

7. **Configure cron jobs (Vercel Cron)**
   - Daily at 02:00 UTC: `GET /api/v1/cron/sync-search`
   - Every 15 min: `GET /api/v1/cron/low-stock-check`
   - Hourly: `GET /api/v1/cron/expire-carts`

### Vercel-specific configuration

`vercel.json`:

```json
{
  "buildCommand": "pnpm --filter @ecom/web build",
  "outputDirectory": "apps/web/.next",
  "installCommand": "pnpm install",
  "framework": "nextjs",
  "regions": ["iad1", "fra1"],
  "crons": [
    { "path": "/api/v1/cron/sync-search", "schedule": "0 2 * * *" },
    { "path": "/api/v1/cron/low-stock-check", "schedule": "*/15 * * * *" },
    { "path": "/api/v1/cron/expire-carts", "schedule": "0 * * * *" }
  ]
}
```

---

## 5. Option B — Self-hosted Docker Compose

**Time to deploy:** 1-2 hours
**Best for:** Full control, on-prem, predictable cost

### Steps

1. **Provision a server** (DigitalOcean, Hetzner, AWS EC2, bare metal)
   - Recommended: 4 vCPU, 16 GB RAM, 200 GB SSD
   - Ubuntu 22.04 LTS or similar

2. **Install Docker + Docker Compose v2**
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sh get-docker.sh
   ```

3. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/meridian.git /opt/meridian
   cd /opt/meridian
   ```

4. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with production values (use `openssl rand -hex 32` for secrets)
   nano .env
   ```

5. **Start the full stack**
   ```bash
   docker compose up -d --build
   ```

6. **Run migrations**
   ```bash
   docker compose run --rm migrate
   ```

7. **Configure reverse proxy** (Caddy or nginx)

   Example Caddyfile:
   ```
   meridian.example {
     reverse_proxy localhost:3000
     encode gzip zstd
     header {
       Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
       X-Content-Type-Options "nosniff"
       X-Frame-Options "SAMEORIGIN"
       Referrer-Policy "strict-origin-when-cross-origin"
     }
   }
   ```

8. **Configure DNS** (A record to server IP)

9. **Set up automatic backups** (see `docs/operations/BACKUP.md`)

10. **Set up monitoring** (see §11)

---

## 6. Option C — Kubernetes

**Time to deploy:** 1-2 days
**Best for:** Large scale, multi-region, complex compliance

### Manifests are in `infra/k8s/`

```bash
# Apply
kubectl apply -f infra/k8s/namespace.yaml
kubectl apply -f infra/k8s/postgres.yaml
kubectl apply -f infra/k8s/redis.yaml
kubectl apply -f infra/k8s/meilisearch.yaml
kubectl apply -f infra/k8s/minio.yaml
kubectl apply -f infra/k8s/app.yaml
kubectl apply -f infra/k8s/ingress.yaml

# Run migrations
kubectl exec -it deploy/meridian-app -- npx prisma migrate deploy
kubectl exec -it deploy/meridian-app -- node tooling/scripts/seed.mjs
```

### Required add-ons

- **cert-manager** for TLS
- **ingress-nginx** or **traefik** for ingress
- **external-secrets** or **sealed-secrets** for secret management
- **prometheus** + **grafana** for monitoring
- **velero** for backups

---

## 7. Option D — AWS (ECS Fargate)

See `docs/deployment/AWS.md` for the full Terraform-based deployment. Highlights:

- **Compute**: ECS Fargate, 2 vCPU / 4 GB per task, 3 tasks (auto-scaling 2-10)
- **Database**: RDS Postgres 16 (Multi-AZ, 100 GB GP3, 7-day automated backup)
- **Cache**: ElastiCache Redis (cache.r6g.large, Multi-AZ)
- **Search**: Meilisearch Cloud or self-hosted on ECS
- **Storage**: S3 with versioning + lifecycle policy
- **Email**: SES or Resend
- **CDN**: CloudFront in front of ALB
- **Secrets**: AWS Secrets Manager
- **Monitoring**: CloudWatch + Sentry

```bash
cd infra/terraform
terraform init
terraform plan -var-file=prod.tfvars
terraform apply
```

---

## 8. Option E — GCP (Cloud Run)

See `docs/deployment/GCP.md`. Highlights:

- **Compute**: Cloud Run, 2 vCPU / 2 GB per instance, min 2 / max 20
- **Database**: Cloud SQL Postgres 16 (HA, 100 GB SSD)
- **Cache**: Memorystore Redis (HA, 2 GB)
- **Storage**: GCS
- **CDN**: Cloud CDN
- **Secrets**: Secret Manager
- **Monitoring**: Cloud Operations + Sentry

```bash
gcloud builds submit --config=cloudbuild.yaml
gcloud run deploy meridian-web \
  --image gcr.io/meridian-prod/web:latest \
  --region us-central1 \
  --min-instances 2 \
  --max-instances 20
```

---

## 9. Post-deployment verification

After every deployment, run:

```bash
# Smoke tests
curl -f https://meridian.example/                # 200
curl -f https://meridian.example/sitemap.xml    # 200
curl -f https://meridian.example/robots.txt     # 200
curl -f https://meridian.example/api/health     # 200 with all checks ok

# SSL check
curl -vI https://meridian.example/ 2>&1 | grep -E "subject:|issuer:|expire date:"

# Headers
curl -I https://meridian.example/ | grep -E "Strict-Transport-Security|Content-Security-Policy|X-Frame-Options"

# Lighthouse
npx lighthouse https://meridian.example/ --output=json --output-path=./lighthouse.json
```

Or use the self-validation script with the production URL:

```bash
SITE_URL=https://meridian.example node tooling/scripts/validate.mjs
```

---

## 10. Rollback procedures

### Vercel
```bash
vercel rollback
```

### Docker
```bash
# Revert to previous image
docker compose pull app
docker compose up -d app
```

### Kubernetes
```bash
kubectl rollout undo deployment/meridian-app
```

### Database migrations

If a migration is destructive, NEVER roll forward without a backup. Always:
1. `pg_dump` the database first
2. Test the migration in staging
3. Run with `--create-only` first, inspect SQL, then `migrate deploy`
4. Have a `down` migration ready

---

## 11. Monitoring and alerting setup

### Sentry (errors)

1. Create a Sentry project at https://sentry.io
2. Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` in env
3. Errors automatically POST to `/api/v1/monitoring/errors` and forward to Sentry
4. Configure alert: email + Slack on `fatal` or `error` level

### Uptime monitoring

Use [Better Stack](https://betterstack.com), [Pingdom](https://pingdom.com), or [UptimeRobot](https://uptimerobot.com) to monitor:
- `https://meridian.example/` (HTTP 200)
- `https://meridian.example/api/health` (HTTP 200, status: ok)

### Logs

Forward container logs to a centralized log service:
- **Self-hosted**: Grafana Loki + Promtail
- **Managed**: DataDog, Better Stack, Logtail

### Metrics

- **Self-hosted**: Prometheus + Grafana
- **Managed**: DataDog, New Relic

Key metrics to alert on:
- `http_requests_total{status="5xx"}` > 1% over 5 min
- `http_request_duration_seconds{quantile="0.99"}` > 2s
- `db_connection_pool_active` > 80% capacity
- `redis_memory_used` > 80% capacity
- `cart_abandonment_rate` > 80% (business KPI)
- `checkout_conversion_rate` < 2% (business KPI)

### Alert routing

- P0 (revenue-impacting): page on-call via PagerDuty
- P1 (degraded): Slack channel, business hours response
- P2 (warnings): daily digest
