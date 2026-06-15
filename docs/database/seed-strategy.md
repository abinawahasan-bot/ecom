# Seed Strategy

## Goals

- **Local dev** in under 2 minutes: a developer can `pnpm db:seed` and have a usable store.
- **Staging**: realistic catalog, customers, orders for load testing and demo.
- **Test**: deterministic, minimal, fast (sub-10s) for unit/integration tests.
- **Production**: NEVER auto-seed. Production seeds are content imports via admin tooling.

## Tooling

- **Prisma Seed** (`prisma db seed` configured in `package.json`).
- **@prisma/seed-script** in `prisma/seed.ts` orchestrator.
- **Faker.js** for realistic synthetic data (no PII from real customers).
- **Factories** pattern: each domain has a factory function returning a valid record.
- **Snapshots** in `prisma/seeds/snapshots/` for fixed test fixtures.

## Environment Strategy

| Environment | Seed profile | Volume | Locale coverage | Idempotent |
|---|---|---|---|---|
| `local` | Full | Small (50 products, 10 customers) | en-US only | Yes |
| `ci` | Minimal | Tiny (5 products, 0 customers) | en-US only | Yes |
| `staging` | Full | Medium (500 products, 100 customers) | en-US, en-GB, de-DE | Yes |
| `production` | **None** | — | — | — |

## Seed Architecture

```
prisma/
├── seed.ts                       # Main entrypoint
├── seeds/
│   ├── config.ts                 # Profile definitions
│   ├── reset.ts                  # Truncate-all in correct FK order
│   ├── lib/
│   │   ├── faker.ts              # Locale-aware faker
│   │   ├── cuid.ts               # Deterministic IDs for tests
│   │   ├── order.ts              # Sequence helper
│   │   └── db.ts                 # Prisma client wrapper
│   ├── factories/
│   │   ├── admin.ts
│   │   ├── customer.ts
│   │   ├── address.ts
│   │   ├── maker.ts
│   │   ├── category.ts
│   │   ├── attribute.ts
│   │   ├── product.ts
│   │   ├── variant.ts
│   │   ├── media.ts
│   │   ├── price.ts
│   │   ├── inventory.ts
│   │   ├── cart.ts
│   │   ├── order.ts
│   │   ├── payment.ts
│   │   ├── fulfillment.ts
│   │   ├── review.ts
│   │   ├── wishlist.ts
│   │   ├── loyalty.ts
│   │   ├── referral.ts
│   │   ├── cms.ts
│   │   ├── article.ts
│   │   ├── author.ts
│   │   └── notification.ts
│   └── profiles/
│       ├── local.ts              # Small dev dataset
│       ├── ci.ts                 # Tiny test dataset
│       └── staging.ts            # Realistic medium dataset
```

## Seed Profiles

### Local Profile (`prisma/seed.ts --profile=local`)

- 1 admin (super_admin), 3 admin (other roles).
- 10 customers (1 Insider tier, 2 Member tier, 7 fresh).
- 5 makers across Portugal, Italy, Japan, US, France.
- 4 root categories: Apparel, Accessories, Home, Objects.
- 12 subcategories (Women, Men, Unisex, Kids, Bags, Hats, etc.).
- 20 attributes (Material, Fit, Sleeve, Care, Color, Size, etc.).
- 50 products (5 per category) with 3–5 variants each.
- 500 product_media records (10 per product: pack, pack_alt, detail, on-figure, lifestyle, swatches).
- 50 prices (default USD; 10 GBP; 5 EUR; 5 JPY).
- 1 location, stock levels for all variants.
- 20 carts (10 active, 5 abandoned, 5 expired).
- 30 orders (mix of statuses) with items, payments, fulfillments.
- 10 reviews.
- 5 wishlists.
- 3 loyalty enrollments (Insider).
- 1 active referral.
- 5 articles, 3 authors.
- 10 CMS documents (homepage, footer, FAQ, policies).
- 5 notification templates.
- 50 notifications (historical).

### CI Profile (`--profile=ci`)

- 1 admin.
- 1 customer.
- 1 maker.
- 1 category.
- 5 attributes.
- 5 products with 2 variants each.
- 5 prices.
- 1 location.
- 0 orders, 0 reviews, 0 wishlists.
- Designed to be the smallest viable dataset for FK integrity.

### Staging Profile (`--profile=staging`)

- 5 admins across roles.
- 100 customers (varying loyalty tiers).
- 50 makers.
- 30 categories.
- 100 attributes.
- 500 products (varied across categories) with 2–8 variants each.
- 5000 product_media records.
- 1000 prices (multiple currencies, some time-bounded).
- 3 locations, full stock levels.
- 1000 orders (varied status, last 90 days).
- 200 reviews.
- 100 wishlists.
- Loyalty enrollments for all 100 customers.
- 50 articles, 10 authors.
- 20 CMS documents.
- 30 notification templates.
- 10000 historical notifications.

## Determinism

- **Fixed seed** for CI: `const SEED = 42` passed to all fakers.
- **Per-test seeds** for unit tests: each test file declares its own seed if needed.
- **Snapshots** for known-good states: `prisma/seeds/snapshots/baseline.json`.

## Reset Procedure

Before each seed run:
```sql
TRUNCATE TABLE
  order_events, order_payments, order_fulfillments, order_items, order_addresses,
  orders, cart_items, carts, returns, return_items, refunds,
  stock_movements, stock_levels,
  product_attributes, product_media, prices, product_variants, products,
  product_categories, attributes, categories, collection_products, collections,
  customer_payment_methods, customer_addresses, customer_identities, customers,
  wishlist_items, wishlists, reviews, review_media, review_helpful,
  rewards, points_ledger, loyalty_enrollments, loyalty_tiers,
  referrals, makers, locations,
  articles, article_authors, authors, cms_revisions, cms_documents,
  notifications, notification_templates,
  audit_log, outbox, idempotency_keys, rate_limits,
  tax_rates, feature_flags, search_synonyms,
  webhook_deliveries, webhook_endpoints, webhook_event_archive,
  admin_users, admin_roles
RESTART IDENTITY CASCADE;
```

The `reset.ts` script runs this in the correct order respecting FK dependencies.

## Factory Pattern

Each factory returns a complete, valid record:

```ts
// prisma/seeds/factories/product.ts
export async function makeProduct(overrides: Partial<Product> = {}): Promise<Product> {
  const maker = overrides.makerId
    ? { id: overrides.makerId }
    : await fakers.maker.one();
  const category = await fakers.category.one();
  const product = await prisma.product.create({
    data: {
      slug: overrides.slug ?? faker.lorem.slug(4),
      status: 'active',
      productType: 'apparel',
      name: overrides.name ?? faker.commerce.productName(),
      shortDescription: faker.lorem.sentence(),
      longDescription: faker.lorem.paragraphs(2),
      makerId: maker.id,
      countryOfOrigin: maker.country,
      longevityIndex: { durability: 4, repairability: 3, timelessness: 5 },
      publishedAt: faker.date.past(),
      ...overrides,
    },
  });
  await makeVariants(product.id, 3);
  await makeMedia(product.id);
  await makePrices(product.id);
  return product;
}
```

## Idempotency

Every seed script is **idempotent**:
- Uses `upsert` with stable keys (e.g., email, slug, SKU).
- Truncates before re-seeding in non-production.
- `pnpm db:seed` can be run multiple times safely.

## Commands

```json
{
  "scripts": {
    "db:seed": "tsx prisma/seed.ts",
    "db:seed:local": "tsx prisma/seed.ts --profile=local",
    "db:seed:ci": "tsx prisma/seed.ts --profile=ci",
    "db:seed:staging": "tsx prisma/seed.ts --profile=staging --reset",
    "db:reset": "prisma migrate reset --force && pnpm db:seed:local",
    "db:studio": "prisma studio"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

## Special Seeding Concerns

### Currency Coverage
For each price, randomly assign currency from the profile's allowed list. For staging, ensure 80% USD, 10% EUR, 5% GBP, 5% other.

### Locale Coverage
For CMS, articles, notification templates, seed at least 2 locales (en-US + en-GB) in local, all 9 launch locales in staging.

### Time-Series Data
For orders, distribute `placedAt` across the last 90 days with realistic patterns:
- Higher volume on weekends.
- Spikes around simulated "campaigns" (e.g., 2x volume on Black Friday week).
- Recent orders (last 24h) are less than older.

### PII Safety
- All customer data is **synthetic** (Faker).
- Email domain is `example.com` (RFC 2606 reserved).
- Phone numbers use `+1555550` prefix (reserved for fiction).
- Names are Faker-generated.

### Visual Assets
- Product images reference public placeholder URLs (e.g., `https://placehold.co/...`).
- Or generate via a service (DALL-E, Midjourney) in a one-time batch, then commit to S3.
- For local dev, use `https://placehold.co/600x800/efe9df/0e0e0c?text=Pack` style placeholders matching brand colors.

### Deterministic Image Generation (Y2)
For staging, use a script that calls an image generation API with the product name + color, then uploads to S3. This produces realistic-looking catalog imagery.

## Production Seeding

**Production data is imported via admin tooling, not seeded:**
- Catalog imported from PIM (Akeneo, Y2) or CSV (Y1).
- Customers come from real sign-ups.
- Orders come from real checkouts.

**Production NEVER runs `db:seed`.** The seed script refuses to run if `DATABASE_URL` matches the production pattern.

## Test Data

For unit tests, factories are imported directly:
```ts
import { makeProduct } from '@/prisma/seeds/factories/product';
const product = await makeProduct({ slug: 'test' });
```

For integration tests, a test database is reset and re-seeded per test file (or per test, for isolation).

For E2E tests, the staging database is used (read-only) or a dedicated test database is seeded with a known baseline.

## Maintenance

- New models added to schema → add a factory in same PR.
- Existing factories updated when schema changes.
- Quarterly review: ensure all locales are covered, no broken references, no orphan records.
