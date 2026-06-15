# Database Optimization

## Connection Management

### PgBouncer in Transaction Mode
- **Mode**: `transaction` pooling (best balance of compatibility and connection reduction).
- **Max client connections**: 5,000 (vs Postgres default 100).
- **Default pool size**: 50 connections per database.
- **Server-side prepared statements**: disabled (Prisma uses `$queryRaw` with explicit prepare when needed).
- **Health checks**: every 30s, automatic failover.

### Application Configuration
```ts
// prisma/client.ts
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'production'
    ? ['error', 'warn']
    : ['query', 'info', 'warn', 'error'],
  datasources: {
    db: {
      url: process.env.DATABASE_POOL_URL,  // PgBouncer endpoint
    },
  },
})
```

### Read/Write Split
```ts
export const writer = new PrismaClient({ datasources: { db: { url: WRITE_URL } } })
export const reader = new PrismaClient({ datasources: { db: { url: READ_URL } } })

// Repository pattern
export class ProductRepository {
  findBySlug(slug: string) { return reader.product.findUnique({ where: { slug } }) }
  create(data: CreateProduct) { return writer.product.create({ data }) }
}
```

## Index Strategy (Operational)

### Index Audit (Weekly Job)
```sql
SELECT
  schemaname || '.' || tablename AS table,
  indexname AS index,
  idx_scan AS scans,
  pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
WHERE idx_scan = 0
  AND indexrelname NOT LIKE '%_pkey'
ORDER BY pg_relation_size(indexrelid) DESC;
```

Drop indexes with 0 scans over 30+ days. Always `DROP INDEX CONCURRENTLY`.

### Index Bloat Check (Monthly)
```sql
SELECT
  schemaname || '.' || tablename AS table,
  indexname,
  pg_size_pretty(pg_relation_size(indexrelid)) AS size,
  round(100 * (pg_relation_size(indexrelid) - pg_relation_size(indexrelid) * 0) /
        nullif(pg_relation_size(indexrelid), 0), 2) AS bloat_pct
FROM pg_stat_user_indexes
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 20;
```

Rebuild bloated indexes:
```sql
REINDEX INDEX CONCURRENTLY idx_products_metadata_gin;
```

## Query Patterns

### N+1 Prevention
Use `include` / `select` for related data, never load-then-loop:

```ts
// ✅ One query with joins
const orders = await prisma.order.findMany({
  where: { customerId },
  include: {
    items: { include: { product: true, variant: true } },
    payments: true,
    fulfillments: true,
  },
})

// ❌ N+1
const orders = await prisma.order.findMany({ where: { customerId } })
for (const order of orders) {
  order.items = await prisma.orderItem.findMany({ where: { orderId: order.id } })
}
```

### Cursor-Based Pagination
For lists > 100 items, use cursor pagination, not offset:

```ts
const products = await prisma.product.findMany({
  take: 20,
  skip: cursor ? 1 : 0,
  cursor: cursor ? { id: cursor } : undefined,
  orderBy: { createdAt: 'desc' },
})
```

### Selective Field Loading
```ts
const products = await prisma.product.findMany({
  select: {
    id: true,
    slug: true,
    name: true,
    primaryMedia: { select: { url: true, altText: true } },
    minPrice: { select: { amountMinor: true, currency: true } },
  },
})
```

### Bulk Operations
```ts
// Bulk insert (single round trip)
await prisma.productVariant.createMany({
  data: variants.map(v => ({ productId, ...v })),
  skipDuplicates: true,
})

// Bulk update with WHERE IN
await prisma.product.updateMany({
  where: { id: { in: ids } },
  data: { status: 'active' },
})
```

### Aggregation Pushdown
```ts
// ✅ Database aggregation
const stats = await prisma.order.aggregate({
  where: { customerId, status: 'delivered' },
  _sum: { totalMinor: true },
  _count: true,
  _avg: { totalMinor: true },
})

// ❌ Loading all orders to compute
const orders = await prisma.order.findMany({ where: ... })
const total = orders.reduce((s, o) => s + o.totalMinor, 0)
```

## Caching Strategy

### Query Cache
- **Hot data** cached in Redis with TTL.
- **Cache key pattern**: `{entity}:{id}:{context}` (e.g., `product:abc123:en-US:USD`).
- **Invalidation** via domain events (e.g., `product.updated` event → evict cache).
- **Stale-while-revalidate** pattern: serve stale, refresh async.

### Read-Through Cache
```ts
async function getProduct(slug: string, locale: string) {
  const cacheKey = `product:${slug}:${locale}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)
  const product = await prisma.product.findUnique({ where: { slug }, include: ... })
  await redis.setex(cacheKey, 3600, JSON.stringify(product))
  return product
}
```

### Write-Through Invalidation
```ts
async function updateProduct(id: string, data: UpdateProduct) {
  const updated = await prisma.product.update({ where: { id }, data })
  await redis.del(`product:${updated.slug}:*`)
  await eventBus.emit('product.updated', { id: updated.id })
  return updated
}
```

## Materialized Views (Y2)

For expensive aggregations (e.g., daily revenue, conversion rates):

```sql
CREATE MATERIALIZED VIEW mv_daily_revenue AS
SELECT
  date_trunc('day', placed_at) AS day,
  currency,
  count(*) AS order_count,
  sum(total_minor) AS revenue_minor
FROM orders
WHERE status IN ('delivered', 'fulfilled', 'shipped')
GROUP BY 1, 2;

CREATE UNIQUE INDEX ON mv_daily_revenue (day, currency);
```

Refreshed via scheduled job:
```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_revenue;
```

## Transaction Patterns

### Optimistic Locking
Use `version` column or `updatedAt` check for concurrent edits:
```ts
await prisma.product.update({
  where: { id, version: currentVersion },
  data: { ..., version: { increment: 1 } },
})
```

### Pessimistic Locking (for stock)
```ts
await prisma.$transaction(async (tx) => {
  const stock = await tx.$queryRaw`
    SELECT * FROM stock_levels
    WHERE variant_id = ${variantId} AND location_id = ${locationId}
    FOR UPDATE
  `
  if (stock.available < quantity) throw new InsufficientStockError()
  await tx.stockLevel.update({ ... })
  await tx.stockMovement.create({ ... })
}, { isolationLevel: 'Serializable' })
```

### Isolation Levels
- **Read Committed** (default) for most operations.
- **Serializable** for stock changes, order placement, payment processing.
- **Repeatable Read** rarely used.

## Hot Path Optimizations

### Product Card Query (PLP)
Target: < 50ms p99.

```ts
const products = await prisma.product.findMany({
  where: {
    status: 'active',
    deletedAt: null,
    categories: { some: { categoryId, category: { visible: true } } },
  },
  select: {
    id: true,
    slug: true,
    name: true,
    media: { where: { isPrimary: true }, select: { url: true, altText: true } },
    variants: {
      select: { prices: { where: { currency }, select: { amountMinor: true }, take: 1 } },
    },
  },
  take: 20,
})
```

Covering index `idx_products_status_published` serves the WHERE.

### Order History
```ts
const orders = await prisma.order.findMany({
  where: { customerId },
  select: {
    id: true, number: true, status: true, totalMinor: true, currency: true,
    createdAt: true, placedAt: true,
    items: { select: { nameSnapshot: true, quantity: true, productImageUrl: true } },
  },
  orderBy: { createdAt: 'desc' },
  take: 20,
})
```

Index `idx_orders_customer_created` covers the WHERE + ORDER BY.

### Cart Summary
```ts
const cart = await prisma.cart.findUnique({
  where: { id: cartId },
  include: {
    items: {
      include: {
        product: { select: { name: true, slug: true, media: { where: { isPrimary: true } } } },
        variant: { select: { sku: true, color: true, size: true } },
      },
    },
  },
})
```

Or simpler, fetch from Redis (cart is already cached there).

## Monitoring Queries

### pg_stat_statements (Top Slow Queries)
```sql
SELECT
  substring(query, 1, 100) AS query,
  calls,
  mean_exec_time,
  total_exec_time,
  rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
```

### Lock Monitoring
```sql
SELECT
  pid,
  usename,
  pg_size_pretty(pg_relation_size(relation)) AS table_size,
  mode,
  granted,
  age(now(), query_start) AS duration,
  substring(query, 1, 100) AS query
FROM pg_locks
JOIN pg_stat_activity USING (pid)
WHERE relation IS NOT NULL
ORDER BY duration DESC;
```

### Replication Lag
```sql
SELECT
  client_addr,
  state,
  sent_lsn,
  replay_lsn,
  (sent_lsn - replay_lsn) AS byte_lag
FROM pg_stat_replication;
```

Alert if byte_lag > 1MB for > 60s.

### Connection Count
```sql
SELECT
  count(*) FILTER (WHERE state = 'active') AS active,
  count(*) FILTER (WHERE state = 'idle') AS idle,
  count(*) AS total,
  (SELECT setting::int FROM pg_settings WHERE name = 'max_connections') AS max
FROM pg_stat_activity;
```

Alert if total > 80% of max.

### Cache Hit Rate
```sql
SELECT
  sum(heap_blks_read) AS heap_read,
  sum(heap_blks_hit) AS heap_hit,
  sum(heap_blks_hit) / nullif(sum(heap_blks_hit) + sum(heap_blks_read), 0) AS ratio
FROM pg_statio_user_tables;
```

Target: > 99%. If < 95%, add indexes or increase shared_buffers.

## SLOs

| Metric | Target | Hard cap |
|---|---|---|
| Query p99 (read) | < 100ms | 500ms |
| Query p99 (write) | < 200ms | 1s |
| Connection pool utilization | < 80% | 90% |
| Replication lag | < 1s | 5s |
| Cache hit rate (DB) | > 99% | 95% |
| Lock wait time p99 | < 100ms | 1s |
| Long-running queries (>5s) | 0 | < 5 concurrent |
| Disk space free | > 30% | 15% |

## Vacuum and Analyze

- **Autovacuum**: enabled with tuned settings for high-churn tables.
- **Manual VACUUM ANALYZE** weekly on partitioned tables after partition creation.
- **ANALYZE** after bulk operations to update statistics.

Tuned autovacuum for high-churn tables:
```sql
ALTER TABLE order_events SET (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02,
  autovacuum_vacuum_cost_limit = 1000
);
```

## Backup Verification

- **Restore test**: daily automated restore from latest snapshot to test instance.
- **Query smoke test**: 10 critical queries run against restored instance; results compared to expected.
- **PITR test**: monthly, restore to a specific timestamp and validate.

## Cost Optimization

### Storage
- **Right-size** Aurora instance class quarterly.
- **Aurora storage auto-scales** to 128TB — no manual intervention.
- **Archive old partitions** to S3 (Glacier for > 1y).

### Compute
- **Reserved instances** for 1-year commit (40% savings).
- **Serverless v2** option for variable workloads (Y2 evaluation).
- **Pause dev DB** on nights/weekends (saves 70% of dev cost).

### Read Traffic
- **Algolia** for search (offloads complex queries).
- **Redis** for hot data (offloads simple lookups).
- **Edge cache** (Vercel/Cloudflare) for static and ISR pages (offloads most reads).

### Index Maintenance
- **Drop unused indexes** (write amplification).
- **Consolidate** overlapping indexes.
- **Partial indexes** instead of full ones where possible.

## Operational Runbooks

Located in `docs/runbooks/`:

- **db-failover.md** — primary read replica promotion, region failover.
- **long-query.md** — kill long queries, identify cause.
- **lock-contention.md** — detect and resolve.
- **disk-full.md** — emergency cleanup, expand storage.
- **restore-from-snapshot.md** — point-in-time recovery.
- **replication-lag.md** — diagnose and resolve.
- **connection-pool-exhausted.md** — PgBouncer saturation handling.

## Quarterly Tasks

- [ ] Index audit (drop unused).
- [ ] Index bloat check (rebuild if needed).
- [ ] Table bloat check (vacuum full if needed).
- [ ] Statistics refresh (ANALYZE).
- [ ] Slow query review (top 20).
- [ ] Connection pool sizing review.
- [ ] SLO compliance review.
- [ ] Cost review.
- [ ] Disaster recovery drill.
- [ ] Capacity forecast update.
