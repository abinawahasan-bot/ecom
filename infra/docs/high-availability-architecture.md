# ABINAWA — High Availability Architecture

## Target: 99.99% Uptime

---

## 1. Architecture Overview

```
Global (Cloudflare)
    │
    ├── CDN (static assets, edge cache)
    ├── WAF (security, rate limiting, DDoS protection)
    ├── DNS Load Balancing (multi-region)
    ├── HTTP/3 (QUIC) termination
    └── Argo Smart Routing (optimized path)
         │
         ▼
─── Region 1 (Active) ───     ─── Region 2 (Standby) ───
│  LB: Nginx (Active)   │     │  LB: Nginx (Standby)   │
│  App: Blue/Green      │     │  App: Blue/Green       │
│  Redis: Primary       │◄────│  Redis: Replica        │
│  DB: Patroni Primary  │◄────│  DB: Patroni Replica   │
│  Cache: Local SSD     │     │  Cache: Local SSD      │
└────────────────────────┘     └────────────────────────┘
```

---

## 2. Multi-Region Strategy

### Region 1 (Primary): us-east-1
- Active traffic handling
- Database primary
- Redis primary
- Full application stack

### Region 2 (Standby): eu-west-1
- Passive traffic (DNS-weighted: 100/0)
- Database replica (streaming replication)
- Redis replica
- Warmed application stack

### Region 3 (DR): ap-southeast-1
- Cold standby
- Weekly DR drills
- Database replica (async replication)

---

## 3. Load Balancing Layers

### Layer 1: DNS (Cloudflare)
```
Global Load Balancer:
  - Primary: region-1.abinawa.internal (weight: 100)
  - Standby:  region-2.abinawa.internal (weight: 0)
  - DR:       region-3.abinawa.internal (weight: 0)
  
  Health checks every 30s
  Failover threshold: 3 consecutive failures
```

### Layer 2: Nginx (Per Region)
```
Nginx Active-Active:
  - 2+ Nginx instances per region
  - Round-robin DNS between instances
  - Health checks via /api/health
  - Session persistence via sticky cookie (abinawa_backend)
```

### Layer 3: Blue-Green (Per Instance)
```
Blue-Green:
  - Blue (port 3001): current production
  - Green (port 3002): staging/new deploy
  - Switch via Nginx upstream reload
  - Zero-downtime deploy
```

---

## 4. Database HA (Patroni)

```
Patroni Cluster:
  - Primary: region-1
  - Replica: region-2 (synchronous)
  - Replica: region-3 (asynchronous)
  - Witness: distributed consensus
  
  Auto-failover: < 30 seconds
  Max data loss: 0 (synchronous commit)
```

### Failover Process
```bash
# Automatic: Patroni detects primary failure
# Promotes best replica to primary
# Standby regions re-connect automatically

# Manual failover
patronictl -c /etc/patroni/config.yml switchover
```

---

## 5. Redis HA (Sentinel)

```
Redis Sentinel:
  - 3 sentinel nodes (quorum: 2)
  - Auto-failover: < 10 seconds
  - Auto-discovery via sentinel
  
  monitor abinawa-cache redis-primary 6379 2
  down-after-milliseconds 5000
  failover-timeout 10000
```

---

## 6. Caching Strategy

### CDN Cache (Cloudflare)
```
Static:     /_next/static/*     → 365 days
            /static/*            → 365 days
            *.jpg, *.png, *.webp → 30 days
            *.woff2, *.ttf       → 365 days

Dynamic:    /*                   → 5 minutes (Edge Cache TTL)
            /api/*               → 0 (bypass)
            /api/products        → 1 minute
```

### Application Cache (Redis)
```
Session data:        15 min TTL
Product listings:     5 min TTL
User profiles:       10 min TTL
Cart data:           30 min TTL
API responses:        1 min TTL
```

### Nginx Proxy Cache
```
Main page:    200 → 5 min, 404 → 1 min
API:          200 → 1 min, 404 → 10s
Cache size:   5GB (main) + 1GB (API)
```

---

## 7. Failure Scenarios & Mitigations

| Failure | Mitigation | RTO | Automatic? |
|---------|-----------|-----|-----------|
| App crash | Systemd restart (always) / Docker restart (policy) | < 10s | Yes |
| App unhealthy | Health check fails → remove from LB | < 30s | Yes |
| Nginx crash | Systemd restart (always) | < 5s | Yes |
| Web server down | Cloudflare failover to next origin | < 30s | Yes |
| Region outage | Cloudflare routes to standby region | < 60s | Yes (DNS LB) |
| DB primary down | Patroni promotes replica | < 30s | Yes |
| Redis primary down | Sentinel promotes replica | < 10s | Yes |
| Full stack failure | Blue-Green switch | < 60s | Manual |
| Bad deploy | Canary detects → auto-rollback | < 5 min | Yes |

---

## 8. Scaling Strategy

### Vertical Scaling (Manual)
```
App:    2 CPU → 4 CPU → 8 CPU
Memory: 1GB → 2GB → 4GB
Redis:  512MB → 1GB → 2GB
DB:     2GB → 4GB → 8GB
```

### Horizontal Scaling (Auto)
```
App:    2 instances → 10+ (behind Nginx LB)
Redis:  Cluster mode (sharding)
DB:     Read replicas for queries
```

### Auto-scaling Trigger
```
CPU > 70%      → add instance
Memory > 80%   → add instance
Request rate > 1000/s → add instance
Response time > 1s p95 → add instance
```

---

## 9. Network Architecture

```
/8  Public:  eth0
        22/tcp  → SSH (bastion only)
        80/tcp  → HTTP → 301 HTTPS
        443/tcp → HTTPS → Nginx → App

/16 Docker:
        172.28.0.0/24  → Frontend (Nginx → App)
        172.28.1.0/24  → Backend (App → DB/Redis)
        172.28.3.0/24  → Cache (Redis)
        172.28.10.0/24 → Observability
```

---

## 10. Disaster Recovery

| Tier | RTO | RPO | Method |
|------|-----|-----|--------|
| Application restart | 5 min | 0 | Systemd/Docker |
| Blue-Green switch | 1 min | 0 | Nginx upstream |
| Database restore | 30 min | 24h | pg_restore from backup |
| Region failover | 2 min | < 1s | Patroni + DNS |
| Full disaster | 2 hours | 1h | S3 backup + Terraform |

---

## 11. SLA Commitments

| Component | Target Uptime | Monthly Downtime |
|-----------|--------------|-----------------|
| Application | 99.99% | 4.32 minutes |
| API | 99.99% | 4.32 minutes |
| Database | 99.995% | 2.16 minutes |
| Redis | 99.99% | 4.32 minutes |
| CDN | 99.999% | 0.43 minutes |
| **Overall** | **99.99%** | **4.32 minutes** |

---

## 12. Capacity Planning

### Current (Baseline)
```
App:    2 CPU / 1GB RAM × 2 instances
Redis:  1 CPU / 512MB
DB:     2 CPU / 2GB RAM / 50GB storage
Nginx:  1 CPU / 256MB
```

### 3-Month Growth (+50%)
```
App:    4 CPU / 2GB RAM × 4 instances
Redis:  2 CPU / 1GB
DB:     4 CPU / 4GB RAM / 100GB storage (+read replicas)
Nginx:  2 CPU / 512MB × 2
```

### 12-Month Growth (+300%)
```
App:    8 CPU / 4GB RAM × 10 instances (auto-scaling)
Redis:  Cluster (3 shards, 2 replicas)
DB:     8 CPU / 16GB RAM / 500GB (+connection pooling, read replicas)
Nginx:  4 CPU / 1GB × 4 (behind Cloudflare)
```
