# ABINAWA — Incident Response Runbook

## Classification: INTERNAL
## Version: 1.0

---

## Table of Contents

1. [Application Down](#1-application-down)
2. [High Error Rate](#2-high-error-rate)
3. [Slow Response Time](#3-slow-response-time)
4. [Database Failure](#4-database-failure)
5. [Redis Cache Failure](#5-redis-cache-failure)
6. [SSL Certificate Expiry](#6-ssl-certificate-expiry)
7. [Disk Full](#7-disk-full)
8. [Memory Exhaustion](#8-memory-exhaustion)
9. [DDoS Attack](#9-ddos-attack)
10. [Security Breach](#10-security-breach)
11. [Deployment Failure](#11-deployment-failure)
12. [DNS Issue](#12-dns-issue)

---

## 1. Application Down

**Severity:** SEV-1
**Symptoms:** 502/503 errors, health check fails, monitoring alert

### Triage
```bash
# Check process
systemctl status abinawa-store
docker ps --filter name=abinawa

# Check ports
ss -tlnp | grep -E '300[012]'

# Check logs
journalctl -u abinawa-store --no-pager -n 100
docker logs --tail 100 abinawa-app

# Check nginx
nginx -t
curl -sf http://127.0.0.1:3000/api/health
```

### Resolution

#### Case A: Port 3000 not listening
```bash
# Restart service
systemctl restart abinawa-store

# Wait 30s and check
sleep 30 && curl -sf http://127.0.0.1:3000/api/health
```

#### Case B: Application starts but fails health check
```bash
# Check environment
env | grep -E "NODE_ENV|PORT|HOSTNAME|DATABASE_URL"

# Check database connectivity
pg_isready -h $DB_HOST -p $DB_PORT

# Check Redis
redis-cli -h $REDIS_HOST ping
```

#### Case C: Nginx proxy failing
```bash
# Check upstream
curl -sI http://127.0.0.1:3001/api/health
curl -sI http://127.0.0.1:3002/api/health

# Reload nginx
nginx -t && systemctl reload nginx

# If that fails, restart nginx
systemctl restart nginx
```

#### Case D: Blue-Green both unhealthy
```bash
# Emergency rollback to previous deploy
./infra/scripts/deploy/rollback.sh deploy previous

# Check after 60s
./infra/scripts/health-check.sh
```

**Escalate if:** Not resolved within 10 minutes

---

## 2. High Error Rate (>5%)

**Severity:** SEV-1
**Symptoms:** Alert triggered, increased 5xx responses

### Triage
```bash
# Check recent nginx errors
tail -100 /var/log/nginx/abinawa-error.log

# Check application logs
journalctl -u abinawa-store --since "5 min ago" -n 200

# Check API response codes
curl -sI https://www.abinawa-store.com/api/health

# Check recent deployments
cat /var/log/abinawa/deploy-history.json | tail -20
```

### Resolution

1. **Check for recent deploy** — if deploy within last 30 min, rollback:
   ```bash
   ./infra/scripts/deploy/rollback.sh deploy previous
   ```

2. **Check for database issues:**
   ```bash
   # Check connection pool
   SELECT count(*) FROM pg_stat_activity;
   
   # Check slow queries
   SELECT query, calls, total_time FROM pg_stat_statements
   ORDER BY total_time DESC LIMIT 10;
   ```

3. **Check for upstream API failures:**
   ```bash
   # Test payment gateway
   curl -sf https://api.stripe.com/v1/health
            
   # Check Meilisearch
   curl -sf http://localhost:7700/health
   ```

**Escalate if:** Error rate > 10% or not resolved within 15 min

---

## 3. Slow Response Time (p95 > 2s)

**Severity:** SEV-2
**Symptoms:** Users reporting slow pages, monitoring alert

### Triage
```bash
# Measure response time from different locations
curl -s -o /dev/null -w "p95: %{time_total}s\n" https://www.abinawa-store.com

# Check nginx upstream response times
tail -100 /var/log/nginx/abinawa-access.log | grep -o '"upstream_response_time":"[^"]*"' | sort -rn | head -10

# Check system load
uptime && top -bn1 | head -5

# Check database query performance
SELECT query, calls, mean_time FROM pg_stat_statements
ORDER BY mean_time DESC LIMIT 10;
```

### Resolution

1. **Scale up resources:**
   ```bash
   docker update --cpus 4 --memory 2g abinawa-app
   ```

2. **Clear application cache:**
   ```bash
   # If Redis-based cache
   redis-cli FLUSHALL

   # If filesystem cache
   rm -rf /var/www/abinawa-store/apps/web/.next/cache/*
   ```

3. **Check for traffic spike:**
   ```bash
   tail -1000 /var/log/nginx/abinawa-access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head -20
   ```

**Escalate if:** Not resolved within 30 minutes

---

## 4. Database Failure

**Severity:** SEV-1
**Symptoms:** Application errors, cannot connect to DB

### Triage
```bash
pg_isready
psql -c "SELECT 1"
df -h /var/lib/postgresql
tail -100 /var/log/postgresql/postgresql-*.log
```

### Resolution

#### Primary failure
```bash
# Check replication status
psql -c "SELECT * FROM pg_stat_replication;"

# If primary is down, promote replica
pg_ctl promote -D /var/lib/postgresql/standby

# Update application config to point to new primary
```

#### Data corruption
```bash
# Stop application
systemctl stop abinawa-store

# Find latest good backup
ls -lt /backup/abinawa/*/database*.dump

# Restore
pg_restore --clean --if-exists --no-owner -d abinawa /backup/latest/dump

# Start application
systemctl start abinawa-store
```

**Escalate if:** Not resolved within 15 minutes

---

## 5. Redis Cache Failure

**Severity:** SEV-2
**Symptoms:** Cache misses, slow pages, session errors

### Triage
```bash
redis-cli ping
redis-cli info memory | grep used_memory_human
redis-cli info stats | grep -E "keyspace_hits|keyspace_misses"
```

### Resolution
```bash
# Restart Redis
docker restart abinawa-redis-primary

# If persistent failure, rebuild from empty
docker compose -f infra/docker/docker-compose.redis.yml down
docker compose -f infra/docker/docker-compose.redis.yml up -d
```

**Escalate if:** Application is impaired for > 10 minutes

---

## 6. SSL Certificate Expiry

**Severity:** SEV-2
**Symptoms:** Browser warnings, monitoring alert

### Triage
```bash
echo | openssl s_client -connect www.abinawa-store.com:443 2>/dev/null | openssl x509 -noout -dates
certbot certificates
```

### Resolution
```bash
# Manual renewal
certbot renew --force-renewal

# Reload nginx
systemctl reload nginx

# Check cron is running
cat /var/log/letsencrypt/letsencrypt.log | tail -20
```

**Escalate if:** Certificate expired already (panic!)

---

## 7. Disk Full

**Severity:** SEV-1
**Symptoms:** Application errors, write failures, monitoring alert

### Triage
```bash
df -h
du -sh /var/log/*
du -sh /var/cache/*
du -sh /docker/overlay2/*
```

### Resolution
```bash
# Clean docker
docker system prune -af --volumes
docker image prune -af

# Clean nginx cache
rm -rf /var/cache/nginx/*

# Rotate logs immediately
logrotate -f /etc/logrotate.d/abinawa-store

# Clean old backups
find /backup -type f -mtime +30 -delete
find /backup -type d -empty -delete

# Clean journalctl
journalctl --vacuum-time=3d
```

**Escalate if:** Available space < 1GB after cleanup

---

## 8. Memory Exhaustion

**Severity:** SEV-1
**Symptoms:** OOM kills, application crashes

### Triage
```bash
free -h
ps aux --sort=-%mem | head -20
dmesg | grep -i "oom\|killed"
cat /var/log/kern.log | grep -i oom
```

### Resolution
```bash
# Restart application with more memory
docker update --memory 2g --memory-swap 2g abinawa-app

# If Redis is using too much
redis-cli memory purge

# Check for memory leak
top -p $(pgrep -d',' -f "node|next")
```

**Escalate if:** Memory > 90% after restart

---

## 9. DDoS Attack

**Severity:** SEV-1
**Symptoms:** Traffic spike, high CPU, many connections

### Immediate Actions
```bash
# Check connection count
ss -tnp | grep ':443' | wc -l

# Check top IPs
tail -10000 /var/log/nginx/abinawa-access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head -20

# Enable rate limiting (may already be enabled)
# Check if Cloudflare is absorbing traffic
curl -sI https://www.abinawa-store.com | grep -i cf-ray
```

### Cloudflare Actions
1. Enable **Under Attack Mode** in Cloudflare dashboard
2. Set **Security Level** to **I'm Under Attack!**
3. Create WAF block rule for offending IPs/ASNs
4. Enable **Rate Limiting** for all endpoints
5. Increase challenge sensitivity

### Server Actions
```bash
# Temporarily block offending IPs
tail -10000 /var/log/nginx/abinawa-access.log | awk '{print $1}' | sort -u | head -100 | while read ip; do
    ufw deny from "$ip"
done

# Increase nginx limits temporarily
sysctl -w net.core.somaxconn=65535
sysctl -w net.ipv4.tcp_max_syn_backlog=65535
```

**Escalate if:** Attack sustained > 15 minutes

---

## 10. Security Breach

**Severity:** SEV-1
**Symptoms:** Unauthorized access, data exfiltration, unknown processes

### Immediate Actions
**STOP. DO NOT SSH DIRECTLY. USE BASTION HOST.**

```bash
# 1. Isolate server
iptables -A INPUT -s 0.0.0.0/0 -j DROP
iptables -A INPUT -s $KNOWN_ADMIN_IPS -j ACCEPT

# 2. Capture memory and disk for forensics
/usr/sbin/fcopy /proc/kcore /forensics/memory.dump
dd if=/dev/sda of=/forensics/disk.img bs=4K status=progress

# 3. Rotate all credentials
# Revoke all API keys, passwords, tokens
# Rotate all secrets in Vault

# 4. Rebuild from clean backup
# 5. Change all passwords
# 6. Review all access logs
```

**Escalate:** IMMEDIATELY to CISO/CTO

---

## 11. Deployment Failure

**Severity:** SEV-2
**Symptoms:** CI/CD pipeline fails, deploy script errors

### Triage
```bash
# Check deploy log
tail -100 /var/log/abinawa/deploy.log

# Check GitHub Actions
# Visit: https://github.com/anomalyco/ecom/actions

# Check container state
docker ps -a --filter name=abinawa
```

### Resolution
```bash
# Rollback via blue-green
./infra/scripts/deploy/blue-green-deploy.sh switch

# Or using rollback manager
./infra/scripts/deploy/rollback.sh deploy previous
```

---

## 12. DNS Issue

**Severity:** SEV-2
**Symptoms:** Can't reach site, DNS errors

### Triage
```bash
dig +short www.abinawa-store.com
dig +short abinawa-store.com
host www.abinawa-store.com
whois abinawa-store.com | grep "Name Server"
```

### Resolution
```bash
# Check Cloudflare status
curl -s https://www.cloudflarestatus.com/api/v2/status.json

# Flush local DNS
systemctl restart systemd-resolved

# Verify nameservers are correct
dig NS abinawa-store.com

# If nameserver mismatch, update at registrar
```

**Escalate if:** Can't resolve within 15 minutes

---

## Runbook Maintenance

- Review quarterly
- Update after each incident
- Validate procedures in drills
- Keep contact list current
- Store off-site copy

---

## Quick Reference Card

| Issue | First Command | Escalate At |
|-------|---------------|-------------|
| App down | `systemctl restart abinawa-store` | 10 min |
| High errors | `./rollback.sh deploy previous` | 15 min |
| DB failure | `pg_ctl promote -D /standby` | 15 min |
| Disk full | `docker system prune -af` | 5 min |
| DDoS | Enable Cloudflare Under Attack mode | 15 min |
| Breach | `iptables -A INPUT -j DROP` | IMMEDIATE |
