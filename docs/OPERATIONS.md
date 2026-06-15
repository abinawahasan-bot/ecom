# MERIDIAN — Operations Runbook

This document is the on-call engineer's reference for operating the MERIDIAN ecommerce platform in production. It covers common operational tasks, incident response, and recovery procedures.

## Table of contents

- [Daily operations](#daily-operations)
- [Monitoring & alerting](#monitoring--alerting)
- [Incident response](#incident-response)
- [Database operations](#database-operations)
- [Cache operations](#cache-operations)
- [Search operations](#search-operations)
- [Object storage operations](#object-storage-operations)
- [Email operations](#email-operations)
- [Deployment operations](#deployment-operations)
- [Disaster recovery](#disaster-recovery)
- [Common tasks](#common-tasks)

---

## Daily operations

### Morning health check (09:00 UTC)

```bash
# 1. Check all systems
curl -f https://meridian.example/api/health | jq

# 2. Check error rate (Sentry)
open https://sentry.io/organizations/meridian/issues/?environment=production

# 3. Check uptime
open https://status.meridian.example

# 4. Check last 24h order volume
psql $DATABASE_URL -c "SELECT count(*), sum(total) FROM orders WHERE created_at > now() - interval '24 hours';"

# 5. Check disk space
df -h | grep -E "/$|/var"

# 6. Check database size
psql $DATABASE_URL -c "SELECT pg_size_pretty(pg_database_size('meridian'));"

# 7. Check Redis memory
redis-cli -u $REDIS_URL INFO memory | grep used_memory_human

# 8. Check email queue
psql $DATABASE_URL -c "SELECT count(*) FROM email_jobs WHERE status = 'pending';"

# 9. Check failed webhooks
psql $DATABASE_URL -c "SELECT count(*) FROM webhook_events WHERE status = 'failed';"
```

### Weekly health check (Monday 10:00 UTC)

- Review Sentry error trends
- Review Lighthouse scores
- Review conversion funnel
- Review support tickets
- Review customer reviews for product issues
- Review `pnpm audit` output for new vulnerabilities
- Verify backups completed successfully
- Test backup restoration (one database, one object)

### Monthly health check (first Monday)

- Apply security patches
- Review and rotate API keys older than 90 days
- Review S3 lifecycle policy; archive old logs
- Capacity planning review
- Disaster recovery drill
- Review and update runbooks

---

## Monitoring & alerting

### Key metrics

| Metric | Alert threshold | Severity |
| --- | --- | --- |
| HTTP 5xx rate | > 0.5% over 5 min | P1 |
| HTTP latency p99 | > 2s over 5 min | P1 |
| Database connection pool | > 80% used | P1 |
| Database CPU | > 80% for 10 min | P1 |
| Redis memory | > 80% used | P1 |
| Sentry error rate | > 1% of requests | P1 |
| Failed webhooks | > 5 in 1 hour | P2 |
| Email bounce rate | > 5% | P2 |
| Cart abandonment | > 90% (suggests checkout bug) | P2 |
| Conversion rate | < 1% (suggests critical issue) | P0 |
| Disk space | < 20% free | P0 |
| Backup age | > 26 hours | P0 |

### Alert routing

- **P0 (revenue-impacting)**: Page on-call via PagerDuty, SMS + phone call
- **P1 (degraded)**: Slack #alerts, business hours response
- **P2 (warning)**: Daily digest email

### On-call rotation

- Primary: weekly rotation, Monday 09:00 UTC handoff
- Secondary: same rotation, escalates if primary doesn't ack in 10 min
- Manager: pages for any P0

---

## Incident response

### Severity levels

| Severity | Definition | Examples | Response time |
| --- | --- | --- | --- |
| **P0** | Site down, revenue impacted | Outage, payment processing broken | 5 min |
| **P1** | Major feature broken | Cart broken, checkout broken, search broken | 15 min |
| **P2** | Minor feature broken | Filter broken, email template wrong | 4 hours |
| **P3** | Cosmetic issue | Typo, color mismatch | 1 week |

### P0 / P1 response procedure

1. **Acknowledge** the page within 5 minutes
2. **Open** incident channel: `#inc-YYYY-MM-DD-shortname`
3. **Page** secondary if needed
4. **Assess**:
   ```bash
   # Check health
   curl -f https://meridian.example/api/health
   # Check error rate
   # Check recent deployments
   # Check database
   # Check external services
   ```
5. **Mitigate** first (rollback, scale up, disable feature)
6. **Resolve** root cause
7. **Communicate**:
   - Internal: Slack #incidents
   - Status page: update within 15 min of detection
   - Customer support: notify
8. **Document** post-incident review within 48 hours

### Status page updates

| Severity | Update frequency | Audience |
| --- | --- | --- |
| P0 | Every 30 min | Public |
| P1 | Every 1 hour | Public |
| P2 | At resolution | Internal |

Templates: `docs/runbooks/status-page/`

---

## Database operations

### Connect to production database

```bash
# Via bastion
ssh bastion.meridian.example
psql $DATABASE_URL

# Via local proxy
psql "postgresql://readonly:pass@meridian-db-proxy.example.com:5432/meridian?sslmode=require"
```

### Slow query log

```sql
-- Top 20 slowest queries (last 24h)
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
```

### Index check

```sql
-- Missing indexes on foreign keys
SELECT conrelid::regclass, conname
FROM pg_constraint
WHERE contype = 'f'
  AND NOT EXISTS (
    SELECT 1 FROM pg_index WHERE indexrelid = pg_constraint.conindid
  );
```

### Backup

```bash
# Manual backup
pg_dump $DATABASE_URL -Fc -f backup-$(date +%Y%m%d-%H%M%S).dump

# Restore to staging
pg_restore -d $STAGING_DATABASE_URL backup-20260101-120000.dump
```

### Migration

```bash
# Generate migration
npx prisma migrate dev --name <name>

# Apply to staging
npx prisma migrate deploy

# Apply to production (with care)
npx prisma migrate deploy

# Rollback
npx prisma migrate resolve --rolled-back <migration_name>
```

### Dangerous operations

These require approval from a senior engineer and a backup before execution:

- `DROP TABLE`
- `TRUNCATE`
- `DELETE` without `WHERE` clause
- `UPDATE` without `WHERE` clause
- Schema migration that drops a column
- Anything affecting more than 10,000 rows

---

## Cache operations

### Connect to Redis

```bash
redis-cli -u $REDIS_URL
```

### Inspect cache

```bash
# Total keys
DBSIZE

# Memory usage
INFO memory

# Top keys by memory
redis-cli -u $REDIS_URL --bigkeys

# Search for a key
KEYS "session:*"
```

### Clear cache (use with care)

```bash
# Clear specific prefix
redis-cli -u $REDIS_URL --scan --pattern "session:*" | xargs -L 100 redis-cli -u $REDIS_URL DEL

# Clear all (DANGER)
redis-cli -u $REDIS_URL FLUSHDB
```

### Rate limit reset (if needed)

```bash
redis-cli -u $REDIS_URL --scan --pattern "ratelimit:*" | xargs -L 100 redis-cli -u $REDIS_URL DEL
```

---

## Search operations

### Reindex all products

```bash
curl -X POST $MEILISEARCH_HOST/indexes/products/documents \
  -H "Authorization: Bearer $MEILISEARCH_API_KEY" \
  -H "Content-Type: application/json" \
  --data-binary @products.json
```

### Check index health

```bash
curl $MEILISEARCH_HOST/health
curl $MEILISEARCH_HOST/indexes/products/stats \
  -H "Authorization: Bearer $MEILISEARCH_API_KEY"
```

### Reset index (DANGER)

```bash
curl -X DELETE $MEILISEARCH_HOST/indexes/products \
  -H "Authorization: Bearer $MEILISEARCH_API_KEY"
```

---

## Object storage operations

### List S3 buckets

```bash
aws s3 ls
```

### Check bucket size

```bash
aws s3api list-objects-v2 --bucket meridian-prod --query "KeyCount,Size" --output json
```

### Find large files

```bash
aws s3api list-objects-v2 --bucket meridian-prod --query "Contents[?Size > \`10485760\`].[Key,Size]" --output table
```

### Restore from backup

```bash
# Download backup
aws s3 cp s3://meridian-backups/2026-01-01/products/ ./restored/ --recursive

# Verify checksums
sha256sum -c checksums.txt

# Upload to production bucket
aws s3 cp ./restored/ s3://meridian-prod/products/ --recursive
```

### Lifecycle policy

Recommended S3 lifecycle policy:
- Standard to IA after 30 days
- IA to Glacier after 90 days
- Glacier to Deep Archive after 365 days
- Expire incomplete multipart uploads after 7 days

---

## Email operations

### Check queue

```sql
SELECT status, count(*) FROM email_jobs GROUP BY status;
```

### Retry failed emails

```sql
UPDATE email_jobs SET status = 'pending', attempts = 0 WHERE status = 'failed';
```

### Replay specific email

```sql
INSERT INTO email_jobs (user_id, template, data, status, created_at)
VALUES ($1, $2, $3, 'pending', now());
```

### Email deliverability check

```bash
# Check SPF
dig TXT meridian.example | grep spf
# Check DKIM
dig TXT s1._domainkey.meridian.example
# Check DMARC
dig TXT _dmarc.meridian.example
# Test address
echo "Test" | mail -s "Test" test@gmail.com
```

---

## Deployment operations

### Standard deploy (CI)

Pushes to `main` automatically deploy via CI:

```bash
git push origin main
```

### Manual deploy (Vercel)

```bash
vercel --prod
```

### Manual deploy (Docker)

```bash
docker compose pull
docker compose up -d --no-deps app
docker compose logs -f app
```

### Manual deploy (Kubernetes)

```bash
kubectl set image deployment/meridian-app app=meridian-prod/web:$VERSION
kubectl rollout status deployment/meridian-app
```

### Rollback

**Vercel**:
```bash
vercel rollback
```

**Docker**:
```bash
docker compose pull app
docker compose up -d --no-deps app
```

**Kubernetes**:
```bash
kubectl rollout undo deployment/meridian-app
```

**Database**:
- See Database operations > Rollback

---

## Disaster recovery

### RPO / RTO targets

- **RPO** (Recovery Point Objective): 1 hour
- **RTO** (Recovery Time Objective): 4 hours

### Backup strategy

| Resource | Frequency | Retention | Storage |
| --- | --- | --- | --- |
| Postgres | Continuous (PITR) + daily snapshot | 30 days | S3 |
| Redis | N/A (cache, rebuildable) | — | — |
| Meilisearch | Weekly snapshot | 30 days | S3 |
| S3 (uploads) | Versioned | 90 days | S3 |
| Configuration | Git | Forever | GitHub |
| Secrets | As changed | Forever | AWS Secrets Manager |

### Recovery scenarios

#### Database loss

```bash
# 1. Provision new database
# 2. Restore from latest backup
pg_restore -d $NEW_DATABASE_URL backup-latest.dump

# 3. Update DATABASE_URL in app config
# 4. Restart app
# 5. Verify health
curl https://meridian.example/api/health
```

#### App loss (Kubernetes)

```bash
# 1. Reapply manifests
kubectl apply -f infra/k8s/

# 2. Verify pods running
kubectl get pods -l app=meridian-app

# 3. Verify health
curl https://meridian.example/api/health
```

#### Full region loss

1. Failover to secondary region (if multi-region)
2. Update DNS to secondary
3. Verify health
4. Communicate to customers

#### Ransomware / data corruption

1. **DO NOT** pay any ransom
2. **Isolate** affected systems (revoke IAM credentials, disconnect from network)
3. **Activate** incident response
4. **Restore** from clean backups
5. **Forensics** investigation
6. **Communicate** to legal, law enforcement, customers as required

---

## Common tasks

### Add a new admin user

```bash
# 1. Insert into database with hashed password
node -e "
const crypto = require('crypto');
const hash = crypto.createHash('sha256').update('temp_password').digest('hex');
console.log(hash);
"

psql $DATABASE_URL -c "INSERT INTO users (email, password_hash, role, name, email_verified) VALUES ('newadmin@meridian.example', '<hash>', 'admin', 'New Admin', true);"

# 2. Send welcome email with reset password link
```

### Reset a customer's password

```bash
# Option 1: Have customer use /forgot-password
# Option 2: Generate a reset link manually
psql $DATABASE_URL -c "INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, now() + interval '1 hour');"
```

### Issue a manual refund

```bash
# 1. Get the order
psql $DATABASE_URL -c "SELECT * FROM orders WHERE id = $1;"

# 2. Refund via Stripe
stripe refunds create --charge $CHARGE_ID --amount $AMOUNT

# 3. Update order
psql $DATABASE_URL -c "UPDATE orders SET status = 'refunded', refunded_at = now() WHERE id = $1;"

# 4. Send refund email
```

### Re-send a confirmation email

```bash
psql $DATABASE_URL -c "INSERT INTO email_jobs (user_id, template, data, status) VALUES ($1, 'order_confirmation', '{\"orderId\":\"$2\"}', 'pending');"
```

### Sync products to search

```bash
curl -X POST https://meridian.example/api/v1/cron/sync-search
```

### Clear customer cart

```sql
DELETE FROM cart_items WHERE user_id = $1;
```

### Ban a customer

```sql
UPDATE users SET banned = true, banned_at = now(), banned_reason = '...' WHERE id = $1;
```

### Unban a customer

```sql
UPDATE users SET banned = false, banned_at = NULL, banned_reason = NULL WHERE id = $1;
```

### Check feature flag state

```sql
SELECT key, value FROM settings WHERE key LIKE 'feature.%';
```

### Toggle feature flag

```sql
UPDATE settings SET value = 'true', updated_at = now() WHERE key = 'feature.new_checkout';
```

### Check rate limit for an IP

```bash
redis-cli -u $REDIS_URL GET "ratelimit:1.2.3.4"
redis-cli -u $REDIS_URL TTL "ratelimit:1.2.3.4"
```

### Clear rate limit for an IP

```bash
redis-cli -u $REDIS_URL DEL "ratelimit:1.2.3.4"
```

---

## Escalation contacts

| Role | Primary | Secondary | Contact |
| --- | --- | --- | --- |
| Engineering Manager | | | eng-mgr@meridian.example |
| CTO | | | cto@meridian.example |
| DevOps | | | devops@meridian.example |
| Security | | | security@meridian.example |
| Customer Support | | | support@meridian.example |
| Legal | | | legal@meridian.example |
| Communications | | | pr@meridian.example |

---

## Useful dashboards

- **Grafana**: https://grafana.meridian.example
- **Sentry**: https://sentry.io/organizations/meridian
- **Stripe**: https://dashboard.stripe.com
- **AWS Console**: https://meridian-prod.signin.aws.amazon.com
- **Status page**: https://status.meridian.example
- **PostgreSQL admin**: https://pgadmin.meridian.example (internal only)

---

## On-call checklist (weekly handoff)

- [ ] Review last week's incidents
- [ ] Review alert fatigue
- [ ] Verify PagerDuty integration
- [ ] Check backup success
- [ ] Review capacity trends
- [ ] Update runbooks (if any changes)
- [ ] Brief incoming on-call
