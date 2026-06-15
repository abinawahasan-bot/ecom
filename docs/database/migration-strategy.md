# Migration Strategy

## Tooling

**Prisma Migrate** is the source of truth for schema migrations.
- `schema.prisma` declares the desired state.
- `prisma migrate dev` generates SQL migrations from diffs.
- `prisma migrate deploy` applies pending migrations to staging/prod.
- `prisma migrate status` reports drift.
- `prisma db pull` (rare, only for emergency introspection).

**Migrations directory layout:**
```
prisma/
├── schema.prisma
├── migrations/
│   ├── 20260604_add_loyalty_tiers/
│   │   └── migration.sql
│   ├── 20260605_seed_initial_admin/
│   │   └── migration.sql
│   ├── 20260610_create_indexes/
│   │   └── migration.sql
│   └── manual/
│       ├── 00_extensions_and_functions.sql
│       ├── 01_partitioning.sql
│       └── 02_row_level_security.sql
└── seed.ts
```

The `migrations/manual/` folder is for hand-written SQL that Prisma cannot generate (extensions, custom functions, partitioning, RLS, triggers). It runs before Prisma's `migrate deploy` via a `predeploy` step.

## Workflow

### Local Development
1. Edit `schema.prisma`.
2. Run `pnpm prisma migrate dev --name descriptive_name`.
3. Prisma generates `prisma/migrations/<timestamp>_<name>/migration.sql` and applies it locally.
4. Commit both the schema change and the generated SQL.

### Pull Request
- CI runs `pnpm prisma migrate diff` against an ephemeral Postgres to validate the migration applies cleanly.
- CI runs `pnpm prisma migrate reset` to ensure migrations are reversible from zero.
- CI runs a baseline restore to confirm migration idempotency.

### Staging Deploy
- `prisma migrate deploy` runs as a one-shot ECS task before the application image deploys.
- Application pods do not run migrations.
- Failed migration halts the deploy and rolls back the new image.

### Production Deploy
- Same as staging, with an additional pre-deploy manual snapshot.
- Migrations run in a single transaction where possible.
- Long-running migrations (e.g., backfill) use batching, not single transactions.

## Zero-Downtime Migration Patterns

### 1. Adding a NOT NULL Column
```sql
-- Step 1: add nullable
ALTER TABLE products ADD COLUMN tags TEXT[];

-- Step 2: backfill in batches (run during deploy)
UPDATE products SET tags = ARRAY[]::TEXT[] WHERE tags IS NULL AND id IN (
  SELECT id FROM products WHERE tags IS NULL LIMIT 10000
);
-- repeat until done

-- Step 3: set NOT NULL (separate release)
ALTER TABLE products ALTER COLUMN tags SET NOT NULL;
ALTER TABLE products ALTER COLUMN tags SET DEFAULT ARRAY[]::TEXT[];
```

### 2. Renaming a Column
```sql
-- Step 1: add new column
ALTER TABLE products ADD COLUMN display_name TEXT;

-- Step 2: dual-write (application code updates both columns)
-- Step 3: backfill old -> new in batches
-- Step 4: switch reads to new column (application change)
-- Step 5: drop old column (separate release, after confirming no usage)
ALTER TABLE products DROP COLUMN name_old;
```

### 3. Adding an Index
Always use `CONCURRENTLY` to avoid blocking writes:
```sql
CREATE INDEX CONCURRENTLY idx_products_tags_gin ON products USING GIN (tags);
```

### 4. Changing a Column Type
```sql
-- Step 1: add new column with new type
ALTER TABLE orders ADD COLUMN total_minor_new BIGINT;

-- Step 2: backfill
UPDATE orders SET total_minor_new = total_minor WHERE total_minor_new IS NULL AND id IN (
  SELECT id FROM orders WHERE total_minor_new IS NULL LIMIT 50000
);

-- Step 3: dual-write and switch reads (app change)
-- Step 4: drop old column
```

### 5. Adding a Foreign Key
```sql
-- Step 1: add column nullable
ALTER TABLE order_events ADD COLUMN shipment_id UUID;

-- Step 2: backfill
UPDATE order_events SET shipment_id = ... WHERE shipment_id IS NULL;

-- Step 3: add FK
ALTER TABLE order_events ADD CONSTRAINT fk_order_events_shipment
  FOREIGN KEY (shipment_id) REFERENCES order_fulfillments(id) ON DELETE SET NULL;
```

## Rollback Strategy

Prisma Migrate does not auto-generate down-migrations. For every breaking migration:
- Create a sibling `rollback.sql` in the migration folder.
- Document the rollback in the migration's `README.md`.
- Test the rollback in staging before applying to prod.

**Manual rollback procedure:**
1. `prisma migrate resolve --rolled-back <migration_name>` to mark it as rolled back.
2. Apply the manual `rollback.sql`.
3. Redeploy the previous application version.
4. Verify with smoke tests.

## Migration SLA

| Migration type | Max duration | Lock impact |
|---|---|---|
| Add nullable column | < 1s | Brief ACCESS EXCLUSIVE |
| Add index CONCURRENTLY | 5–60 min | None |
| Backfill batch | Hours | None (chunked) |
| Rename column | 1 deploy cycle | Two-phase (dual-write) |
| Type change | 1 deploy cycle | Two-phase (new column) |
| Add FK | < 1s | Brief validation scan |

**Long migrations** run in scheduled jobs (off-peak, monitored, cancellable).

## Pre-Migration Checklist

- [ ] Migration tested in local + staging.
- [ ] Rollback script written and tested.
- [ ] Estimated runtime communicated to ops.
- [ ] Pre-migration snapshot triggered.
- [ ] Feature flag if dual-write required.
- [ ] Application code change merged and deployed first.
- [ ] On-call notified (SEV3 minimum).

## CI Gates

```yaml
# .github/workflows/pr.yml (excerpt)
- name: Validate migration
  run: |
    docker run --rm postgres:16
    pnpm prisma migrate deploy
    pnpm prisma migrate status
- name: Verify reset works
  run: |
    pnpm prisma migrate reset --force
    pnpm prisma migrate deploy
- name: Diff check
  run: pnpm prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma
```

## Production Deploy Procedure

```
1. Trigger pre-migration snapshot (manual, tagged pre-mig-<ts>-<pr>)
2. Apply manual SQL files (extensions, functions, partitioning, RLS)
3. prisma migrate deploy (one-shot ECS task)
4. Verify migration status (no drift, all applied)
5. Run smoke test suite
6. Deploy application image
7. Monitor error rates for 30 min
8. If anomaly detected: rollback via ECS, then apply rollback.sql
```

## Partition Management

Partitioned tables (order_events, audit_log, outbox, stock_movements) require ongoing partition creation:
- Weekly job: `SELECT public.ensure_all_partitions();`
- Maintains 1 month back to 3 months forward.
- Old partitions detached and archived to S3 monthly.

## Drift Detection

`prisma migrate status` runs as a scheduled job (every 6h) in production. If drift is detected:
- Alert: SEV3 to DBA on-call.
- Investigate: someone ran a manual schema change.
- Remediate: either `prisma db pull` to capture it as a migration, or `prisma migrate resolve` to ignore.

## ADR References

- ADR-0009: Prisma vs Drizzle (Prisma chosen for Y1).
- ADR-0010: Sanity for CMS.
- (Future) ADR for partitioning strategy, RLS strategy, archival.
