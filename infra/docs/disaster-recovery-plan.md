# ABINAWA — Disaster Recovery Plan

## Classification: CRITICAL
## Owner: Platform Engineering
## RPO: 24 hours (point-in-time recovery)
## RTO: 2 hours (full stack recovery)

---

## 1. Recovery Tiers

| Tier | Scope | RTO | RPO | Frequency |
|------|-------|-----|-----|-----------|
| T1 | Application crash/restart | 5 min | 0 | Weekly drill |
| T2 | Server failure (hardware) | 30 min | 24h | Monthly drill |
| T3 | Data corruption | 1 hour | 24h | Quarterly drill |
| T4 | Region failure (cloud) | 2 hours | 24h | Bi-annual drill |
| T5 | Full disaster (multi-region) | 4 hours | 1h | Annual drill |

---

## 2. Backup Strategy

### 2.1 Database Backups
- **Schedule:** Daily full backup at 02:00 UTC
- **Type:** PostgreSQL custom format (pg_dump -Fc)
- **Retention:** 30 days local, 90 days S3
- **Encryption:** AES-256-GCM via Vault Transit
- **Verification:** Automated restore test every Sunday

### 2.2 File Backups
- **Application code:** Git repository (GitHub)
- **Uploads:** Daily incremental tar.zst → S3
- **Configs:** Nginx, Systemd, Env files → /backup
- **SSL certs:** Certbot auto-renew, backup to S3

### 2.3 Backup Storage
```
Local:     /backup/abinawa/YYYY-MM-DD_HH-MM-SS/
S3:        s3://abinawa-backups/production/YYYY/MM/DD/
Encryption: Vault Transit key: abinawa-pii
```

---

## 3. Recovery Procedures

### 3.1 T1 — Application Crash

```bash
# 1. Check application status
systemctl status abinawa-store
docker ps --filter name=abinawa

# 2. Restart application
systemctl restart abinawa-store
# OR
docker compose -f infra/docker/docker-compose.yml restart app

# 3. Health check
./infra/scripts/health-check.sh

# 4. If restart fails → rollback
./infra/scripts/deploy/rollback.sh deploy previous
```

### 3.2 T2 — Server Failure

```bash
# 1. Provision new server
# 2. Run setup script
bash infra/scripts/setup-all.sh

# 3. Restore latest backup
LATEST=$(find /backup/abinawa -maxdepth 1 -type d -name "20*" | sort -r | head -1)
./infra/backup/backup.sh --restore "$LATEST"

# 4. Verify application
./infra/scripts/health-check.sh
```

### 3.3 T3 — Data Corruption

```bash
# 1. Stop application
systemctl stop abinawa-store

# 2. Find last good backup
ls -lt /backup/abinawa/*/database*.dump

# 3. Restore database
pg_restore --clean --if-exists --no-owner \
    -d abinawa \
    /backup/abinawa/2026-06-15_02-00-00/database-abinawa.dump

# 4. Start application and verify
systemctl start abinawa-store
./infra/scripts/health-check.sh
```

### 3.4 T4 — Region Failure

```bash
# 1. Promote standby region DNS
curl -X POST https://api.cloudflare.com/.../dns_records/... \
    -H "Authorization: Bearer $CF_TOKEN" \
    -d '{"content": "STANDBY_REGION_IP"}'

# 2. Activate standby database
pg_ctl promote -D /var/lib/postgresql/standby

# 3. Start application on standby
systemctl start abinawa-store

# 4. Verify replication status
# 5. Update monitoring targets
```

### 3.5 T5 — Full Disaster

```bash
# 1. Provision new infrastructure (Terraform/Pulumi)
terraform init && terraform apply -auto-approve

# 2. Bootstrap new server
bash infra/scripts/setup-all.sh

# 3. Restore from S3 backup
aws s3 sync s3://abinawa-backups/production/latest/ /backup/abinawa/
./infra/backup/backup.sh --restore /backup/abinawa/latest

# 4. Point DNS to new server
# 5. Verify full stack
./infra/scripts/health-check.sh
```

---

## 4. High Availability Architecture

```
                     ┌─────────────┐
                     │  Cloudflare  │
                     │  (Global LB) │
                     └──────┬──────┘
                            │
              ┌─────────────┼─────────────┐
              │             │             │
         ┌────┴────┐  ┌────┴────┐  ┌────┴────┐
         │ Region 1 │  │ Region 2 │  │ Region 3 │
         │ (Active) │  │(Standby) │  │(Standby) │
         └────┬────┘  └────┬────┘  └────┬────┘
              │             │             │
         ┌────┴────┐  ┌────┴────┐  ┌────┴────┐
         │  Nginx  │  │  Nginx  │  │  Nginx  │
         │  LB     │  │  LB     │  │  LB     │
         └────┬────┘  └────┬────┘  └────┬────┘
              │             │             │
         ┌────┴────┐  ┌────┴────┐  ┌────┴────┐
         │ App     │  │ App     │  │ App     │
         │ Blue    │  │ Blue    │  │ Blue    │
         │ Green   │  │ Green   │  │ Green   │
         └────┬────┘  └────┬────┘  └────┬────┘
              │             │             │
         ┌────┴────┐  ┌────┴────┐  ┌────┴────┐
         │ Redis   │  │ Redis   │  │ Redis   │
         │ Primary │  │ Replica │  │ Replica │
         └────┬────┘  └────┬────┘  └────┬────┘
              │             │             │
         ┌────┴────────────┴────────────┴────┐
         │       PostgreSQL (Patroni HA)      │
         │   Primary │ Replica │ Replica      │
         └────────────────────────────────────┘
```

---

## 5. Incident Communication

| Severity | Response Time | Notify | Channel |
|----------|--------------|--------|---------|
| SEV-1 (Critical) | 5 min | PagerDuty + Slack + Email | `#abinawa-sev1` |
| SEV-2 (High) | 15 min | Slack + Email | `#abinawa-sev2` |
| SEV-3 (Medium) | 1 hour | Slack | `#abinawa-sev3` |
| SEV-4 (Low) | Next business day | Email | `#abinawa-ops` |

### Escalation Chain
1. On-call engineer (primary)
2. On-call engineer (secondary)
3. Engineering lead
4. VP of Engineering
5. CTO

---

## 6. Testing Schedule

| Test | Frequency | Type | Expected RTO |
|------|-----------|------|-------------|
| Application restart | Weekly | Automated | < 5 min |
| Database restore | Weekly | Automated | < 30 min |
| Blue-green switch | Monthly | Automated | < 1 min |
| Server failover | Monthly | Manual | < 30 min |
| Full DR drill | Quarterly | Manual | < 2 hours |
| Multi-region failover | Bi-annual | Manual | < 4 hours |

---

## 7. Recovery Checklist

### Immediate (First 5 Minutes)
- [ ] Acknowledge incident in PagerDuty
- [ ] Post in `#abinawa-sev1` with severity
- [ ] Determine impact scope
- [ ] Check monitoring dashboards
- [ ] Review recent deploys/changes

### Assessment (5-15 Minutes)
- [ ] Is the application running? (`systemctl status`)
- [ ] Is the database accessible? (`pg_isready`)
- [ ] Is Redis cache responding? (`redis-cli ping`)
- [ ] Is Nginx proxying correctly? (`nginx -t`)
- [ ] Are SSL certificates valid? (`openssl s_client`)
- [ ] Is DNS resolving correctly? (`dig www.abinawa-store.com`)

### Recovery (15-60 Minutes)
- [ ] Execute recovery procedure per tier (Section 3)
- [ ] Verify application health
- [ ] Verify database integrity
- [ ] Verify cache warming
- [ ] Run `health-check.sh`
- [ ] Monitor error rates for 15 minutes

### Post-Recovery (1-4 Hours)
- [ ] Perform root cause analysis
- [ ] Update runbook if gaps found
- [ ] Schedule blameless post-mortem
- [ ] Update monitoring alerts if needed
- [ ] File engineering tickets for improvements

---

## 8. Key Contacts

| Role | Name | Phone | Email |
|------|------|-------|-------|
| On-call Engineer | rotation | via PagerDuty | oncall@abinawa.com |
| Engineering Lead | TBD | TBD | eng-lead@abinawa.com |
| Database Admin | TBD | TBD | dba@abinawa.com |
| Security Officer | TBD | TBD | security@abinawa.com |
| Cloudflare Admin | TBD | TBD | infra@abinawa.com |
