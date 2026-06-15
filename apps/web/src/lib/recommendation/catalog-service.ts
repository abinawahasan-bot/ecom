import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { NotFoundError, ValidationError, DuplicateError } from './recommendation-errors'
import { generateId, isValidCategory, isValidCurrency, nowIso } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import {
  getProductBySku,
  listCatalog,
} from './recommendation-store'
import type {
  CreateProductCatalogInput,
  ProductCatalog,
  ProductCategory,
  RecommendationStore,
  UpdateProductCatalogInput,
} from './recommendation-types'

export function createCatalogProduct(
  store: RecommendationStore,
  input: CreateProductCatalogInput,
): ProductCatalog {
  if (!input.sku || input.sku.trim().length === 0) throw new ValidationError('SKU is required', 'sku')
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Product name is required', 'name')
  if (!input.productId || input.productId.trim().length === 0) throw new ValidationError('Product ID is required', 'productId')
  if (!input.brand || input.brand.trim().length === 0) throw new ValidationError('Brand is required', 'brand')
  if (!isValidCategory(input.category)) throw new ValidationError(`Invalid category: ${String(input.category)}`, 'category')
  if (!isValidCurrency(input.baseCurrency)) throw new ValidationError(`Invalid currency: ${input.baseCurrency}`, 'baseCurrency')
  if (input.basePrice < 0) throw new ValidationError('Base price cannot be negative', 'basePrice')
  if (RECOMMENDATION_CONFIG.enforceUniqueCatalogSkus && getProductBySku(store, input.sku)) {
    throw new DuplicateError('Product catalog', 'sku')
  }

  const now = nowIso()
  const product: ProductCatalog = {
    id: generateId('pc'),
    sku: input.sku,
    productId: input.productId,
    name: input.name,
    description: input.description,
    category: input.category,
    ...(input.subcategory !== undefined ? { subcategory: input.subcategory } : {}),
    brand: input.brand,
    basePrice: input.basePrice,
    baseCurrency: input.baseCurrency,
    attributes: input.attributes,
    tags: input.tags,
    collections: input.collections,
    relatedSkus: input.relatedSkus,
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    active: true,
    launchedAt: input.launchedAt ?? now,
    createdAt: now,
    updatedAt: now,
  }
  store.catalog.set(product.sku, product)
  appendEvent(store, 'catalog.product_created', { sku: product.sku, name: product.name, category: product.category })
  return product
}

export function updateCatalogProduct(
  store: RecommendationStore,
  sku: string,
  input: UpdateProductCatalogInput,
): ProductCatalog {
  const existing = getProductBySku(store, sku)
  if (!existing) throw new NotFoundError('Product catalog', sku)

  if (input.category !== undefined && !isValidCategory(input.category)) {
    throw new ValidationError(`Invalid category: ${String(input.category)}`, 'category')
  }
  if (input.baseCurrency !== undefined && !isValidCurrency(input.baseCurrency)) {
    throw new ValidationError(`Invalid currency: ${input.baseCurrency}`, 'baseCurrency')
  }
  if (input.basePrice !== undefined && input.basePrice < 0) {
    throw new ValidationError('Base price cannot be negative', 'basePrice')
  }

  const updated: ProductCatalog = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.subcategory !== undefined ? { subcategory: input.subcategory } : {}),
    ...(input.brand !== undefined ? { brand: input.brand } : {}),
    ...(input.basePrice !== undefined ? { basePrice: input.basePrice } : {}),
    ...(input.baseCurrency !== undefined ? { baseCurrency: input.baseCurrency } : {}),
    ...(input.attributes !== undefined ? { attributes: input.attributes } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.collections !== undefined ? { collections: input.collections } : {}),
    ...(input.relatedSkus !== undefined ? { relatedSkus: input.relatedSkus } : {}),
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    updatedAt: nowIso(),
  }
  store.catalog.set(sku, updated)
  appendEvent(store, 'catalog.product_updated', { sku, fields: Object.keys(input) })
  return updated
}

export function discontinueCatalogProduct(store: RecommendationStore, sku: string): ProductCatalog {
  const existing = getProductBySku(store, sku)
  if (!existing) throw new NotFoundError('Product catalog', sku)
  const updated: ProductCatalog = { ...existing, active: false, updatedAt: nowIso() }
  store.catalog.set(sku, updated)
  appendEvent(store, 'catalog.product_discontinued', { sku })
  return updated
}

export function reactivateCatalogProduct(store: RecommendationStore, sku: string): ProductCatalog {
  const existing = getProductBySku(store, sku)
  if (!existing) throw new NotFoundError('Product catalog', sku)
  const updated: ProductCatalog = { ...existing, active: true, updatedAt: nowIso() }
  store.catalog.set(sku, updated)
  appendEvent(store, 'catalog.product_updated', { sku, fields: ['active'] })
  return updated
}

export function searchCatalog(
  store: RecommendationStore,
  query: string,
  category?: ProductCategory,
): ProductCatalog[] {
  const all = listCatalog(store, true)
  const q = query.trim().toLowerCase()
  return all.filter((p) => {
    if (category !== undefined && p.category !== category) return false
    if (q.length === 0) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    )
  })
}

export function listActiveProductsInCatalog(store: RecommendationStore): ProductCatalog[] {
  return listCatalog(store, false)
}

export function listByCategory(store: RecommendationStore, category: ProductCategory): ProductCatalog[] {
  return listActiveProductsInCatalog(store).filter((p) => p.category === category)
}

export function listByBrand(store: RecommendationStore, brand: string): ProductCatalog[] {
  return listActiveProductsInCatalog(store).filter((p) => p.brand === brand)
}

export function listRelatedSkus(store: RecommendationStore, sku: string): ProductCatalog[] {
  const product = getProductBySku(store, sku)
  if (!product) return []
  return product.relatedSkus
    .map((s) => getProductBySku(store, s))
    .filter((p): p is ProductCatalog => p !== undefined && p.active)
}
