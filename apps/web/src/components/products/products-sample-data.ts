import type { Product, ProductStore } from '@/lib/products'
import { appendAudit, createProductsStore, getProductStats } from '@/lib/products'
import { buildProduct, buildProductSeed, buildProductStore } from './products-test-fixtures'

export function buildProductStoreSample(): ProductStore {
  const store = createProductsStore()
  const seed = buildProductSeed()
  for (const p of seed) store.products.set(p.id, p)
  appendAudit(store, 'products.hydrate', { count: seed.length })
  return store
}

export function buildProductStoreWith(n: number): ProductStore {
  const store = buildProductStore()
  for (let i = 0; i < n; i++) {
    const p = buildProduct({ id: `p${i + 1}`, sku: `SKU-${String(i + 1).padStart(3, '0')}`, name: `Product ${i + 1}`, price: 50 + i * 10 })
    store.products.set(p.id, p)
  }
  return store
}

export function buildProductStatsSample() { return getProductStats(buildProductStoreSample()) }
export const productsSampleSeed: Product[] = buildProductSeed()
export const productSample = buildProduct()
export { buildProduct }
