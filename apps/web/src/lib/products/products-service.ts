import { ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError } from './products-errors'
import { generateId, generateSlug, isValidStatus, isValidType, isValidVisibility, nowIso } from './products-helpers'
import { appendAudit, getProductById, getProductBySku, listAllProducts, nextSequence } from './products-store'
import { PRODUCTS_CONFIG } from './products-config'
import type { Product, ProductStore } from './products-types'

export interface CreateProductInput {
  sku: string
  name: string
  description?: string
  shortDescription?: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  currency?: string
  status?: 'draft' | 'active' | 'archived' | 'out_of_stock' | 'discontinued'
  visibility?: 'visible' | 'hidden' | 'catalog_only' | 'search_only'
  type?: 'physical' | 'digital' | 'bundle' | 'subscription' | 'service'
  categories?: string[]
  tags?: string[]
  vendor?: string
  taxable?: boolean
  weight?: number
  inventoryQuantity?: number
  lowStockThreshold?: number
  trackInventory?: boolean
  allowBackorder?: boolean
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string[]
}

function validateCreate(input: CreateProductInput): void {
  if (!input.sku || typeof input.sku !== 'string' || input.sku.length > 64) throw new ValidationError('SKU is required and must be ≤64 chars', 'sku')
  if (!input.name || typeof input.name !== 'string' || input.name.length > PRODUCTS_CONFIG.maxNameLength) throw new ValidationError(`Name is required and must be ≤${PRODUCTS_CONFIG.maxNameLength} chars`, 'name')
  if (input.description !== undefined && (typeof input.description !== 'string' || input.description.length > PRODUCTS_CONFIG.maxDescriptionLength)) throw new ValidationError(`Description must be ≤${PRODUCTS_CONFIG.maxDescriptionLength} chars`, 'description')
  if (input.shortDescription !== undefined && (typeof input.shortDescription !== 'string' || input.shortDescription.length > PRODUCTS_CONFIG.maxShortDescriptionLength)) throw new ValidationError(`Short description must be ≤${PRODUCTS_CONFIG.maxShortDescriptionLength} chars`, 'shortDescription')
  if (typeof input.price !== 'number' || input.price < 0) throw new ValidationError('Price must be non-negative', 'price')
  if (input.compareAtPrice !== undefined && (typeof input.compareAtPrice !== 'number' || input.compareAtPrice < 0)) throw new ValidationError('Compare at price must be non-negative', 'compareAtPrice')
  if (input.costPrice !== undefined && (typeof input.costPrice !== 'number' || input.costPrice < 0)) throw new ValidationError('Cost price must be non-negative', 'costPrice')
  if (input.weight !== undefined && (typeof input.weight !== 'number' || input.weight < 0)) throw new ValidationError('Weight must be non-negative', 'weight')
  if (input.status !== undefined && !isValidStatus(input.status)) throw new ValidationError('Invalid status', 'status')
  if (input.visibility !== undefined && !isValidVisibility(input.visibility)) throw new ValidationError('Invalid visibility', 'visibility')
  if (input.type !== undefined && !isValidType(input.type)) throw new ValidationError('Invalid type', 'type')
  if (input.categories && (input.categories.length > PRODUCTS_CONFIG.maxCategoryCount || input.categories.some((c) => typeof c !== 'string' || c.length > 64))) throw new ValidationError(`Categories must be ≤${PRODUCTS_CONFIG.maxCategoryCount} strings of ≤64 chars`, 'categories')
  if (input.tags && (input.tags.length > PRODUCTS_CONFIG.maxTagCount || input.tags.some((t) => typeof t !== 'string' || t.length > 32))) throw new ValidationError(`Tags must be ≤${PRODUCTS_CONFIG.maxTagCount} strings of ≤32 chars`, 'tags')
  if (input.seoKeywords && input.seoKeywords.length > PRODUCTS_CONFIG.maxKeywordCount) throw new ValidationError(`SEO keywords must be ≤${PRODUCTS_CONFIG.maxKeywordCount}`, 'seoKeywords')
}

export function createProduct(store: ProductStore, input: CreateProductInput): Product {
  validateCreate(input)
  if (getProductBySku(store, input.sku)) throw new ConflictError(`SKU '${input.sku}' already exists`, 'sku')
  const id = generateId('prd')
  const now = nowIso()
  const status = input.status ?? 'draft'
  const product: Product = {
    id, sku: input.sku, name: input.name, slug: generateSlug(input.name),
    description: input.description ?? '', shortDescription: input.shortDescription ?? '',
    price: input.price, ...(input.compareAtPrice !== undefined ? { compareAtPrice: input.compareAtPrice } : {}), ...(input.costPrice !== undefined ? { costPrice: input.costPrice } : {}),
    currency: input.currency ?? 'USD', status, visibility: input.visibility ?? 'visible',
    type: input.type ?? 'physical',
    categories: [...(input.categories ?? [])], tags: [...(input.tags ?? [])],
    images: [], variants: [],
    inventory: { quantity: input.inventoryQuantity ?? 0, reserved: 0, available: input.inventoryQuantity ?? 0, lowStockThreshold: input.lowStockThreshold ?? PRODUCTS_CONFIG.lowStockThreshold, trackInventory: input.trackInventory ?? true, allowBackorder: input.allowBackorder ?? false },
    ...(input.weight !== undefined ? { weight: input.weight } : {}),
    seo: { ...(input.seoTitle !== undefined ? { title: input.seoTitle } : {}), ...(input.seoDescription !== undefined ? { description: input.seoDescription } : {}), keywords: [...(input.seoKeywords ?? [])], slug: generateSlug(input.name) },
    attributes: {}, relatedProducts: [],
    vendor: input.vendor ?? 'Meridian', taxable: input.taxable ?? true,
    createdAt: now, updatedAt: now,
    ...(status === 'active' ? { publishedAt: now } : {}),
  }
  store.products.set(id, product)
  nextSequence(store)
  appendAudit(store, 'products.product_created', { id, sku: product.sku, name: product.name })
  return product
}

export function updateProduct(store: ProductStore, id: string, input: Partial<Omit<Product, 'id' | 'sku' | 'createdAt'>>): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.length > PRODUCTS_CONFIG.maxNameLength) throw new ValidationError(`Name must be ≤${PRODUCTS_CONFIG.maxNameLength} chars`, 'name')
    existing.name = input.name
    existing.slug = generateSlug(input.name)
    existing.seo = { ...existing.seo, slug: existing.slug }
  }
  if (input.description !== undefined) existing.description = input.description
  if (input.shortDescription !== undefined) existing.shortDescription = input.shortDescription
  if (input.price !== undefined) {
    if (input.price < 0) throw new ValidationError('Price must be non-negative', 'price')
    existing.price = input.price
  }
  if (input.compareAtPrice !== undefined) existing.compareAtPrice = input.compareAtPrice
  if (input.costPrice !== undefined) existing.costPrice = input.costPrice
  if (input.visibility !== undefined && isValidVisibility(input.visibility)) existing.visibility = input.visibility
  if (input.weight !== undefined) existing.weight = input.weight
  if (input.categories !== undefined) {
    if (input.categories.length > PRODUCTS_CONFIG.maxCategoryCount) throw new ValidationError(`Categories must be ≤${PRODUCTS_CONFIG.maxCategoryCount}`, 'categories')
    existing.categories = [...input.categories]
  }
  if (input.tags !== undefined) {
    if (input.tags.length > PRODUCTS_CONFIG.maxTagCount) throw new ValidationError(`Tags must be ≤${PRODUCTS_CONFIG.maxTagCount}`, 'tags')
    existing.tags = [...input.tags]
  }
  if (input.relatedProducts !== undefined) {
    if (input.relatedProducts.length > PRODUCTS_CONFIG.maxRelatedCount) throw new ValidationError(`Related must be ≤${PRODUCTS_CONFIG.maxRelatedCount}`, 'relatedProducts')
    if (input.relatedProducts.includes(id)) throw new ValidationError('Product cannot relate to itself', 'relatedProducts')
    existing.relatedProducts = [...input.relatedProducts]
  }
  if (input.attributes !== undefined) existing.attributes = { ...input.attributes }
  existing.updatedAt = nowIso()
  appendAudit(store, 'products.product_updated', { id })
  return existing
}

function transitionStatus(store: ProductStore, id: string, to: Product['status']): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (!isValidStatus(to)) throw new ValidationError('Invalid status', 'status')
  const allowed = PRODUCTS_CONFIG.allowedStatusTransitions[existing.status]
  if (!allowed.includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const previous = existing.status
  existing.status = to
  const now = nowIso()
  existing.updatedAt = now
  if (to === 'active' && previous === 'draft') existing.publishedAt = now
  if (to === 'archived') existing.archivedAt = now
  appendAudit(store, 'products.status_changed', { id, from: previous, to })
  return existing
}

export function activateProduct(store: ProductStore, id: string): Product { return transitionStatus(store, id, 'active') }
export function archiveProduct(store: ProductStore, id: string): Product { return transitionStatus(store, id, 'archived') }
export function discontinueProduct(store: ProductStore, id: string): Product { return transitionStatus(store, id, 'discontinued') }
export function setOutOfStock(store: ProductStore, id: string): Product { return transitionStatus(store, id, 'out_of_stock') }
export function unpublishProduct(store: ProductStore, id: string): Product { return transitionStatus(store, id, 'draft') }

export function adjustInventory(store: ProductStore, id: string, delta: number): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (!existing.inventory.trackInventory) throw new ValidationError('Inventory is not tracked for this product', 'inventory')
  const next = existing.inventory.quantity + delta
  if (next < 0) throw new ValidationError('Inventory cannot go below zero', 'inventory')
  existing.inventory.quantity = next
  existing.inventory.available = Math.max(0, next - existing.inventory.reserved)
  if (existing.inventory.available === 0 && existing.status === 'active') existing.status = 'out_of_stock'
  if (existing.inventory.available > 0 && existing.status === 'out_of_stock') existing.status = 'active'
  existing.updatedAt = nowIso()
  appendAudit(store, 'products.inventory_adjusted', { id, delta, next })
  return existing
}

export function reserveInventory(store: ProductStore, id: string, quantity: number): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (!existing.inventory.trackInventory) throw new ValidationError('Inventory is not tracked for this product', 'inventory')
  if (existing.inventory.available < quantity && !existing.inventory.allowBackorder) throw new ValidationError('Insufficient inventory', 'inventory')
  existing.inventory.reserved += quantity
  existing.inventory.available = Math.max(0, existing.inventory.quantity - existing.inventory.reserved)
  existing.updatedAt = nowIso()
  appendAudit(store, 'products.inventory_reserved', { id, quantity })
  return existing
}

export function addProductImage(store: ProductStore, id: string, image: { url: string; altText: string; position?: number; width?: number; height?: number }): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (existing.images.length >= PRODUCTS_CONFIG.maxImageCount) throw new ValidationError(`Max ${PRODUCTS_CONFIG.maxImageCount} images`, 'images')
  if (!image.url || typeof image.url !== 'string') throw new ValidationError('Image URL is required', 'url')
  const img = { id: generateId('img'), url: image.url, altText: image.altText ?? '', position: image.position ?? existing.images.length, ...(image.width !== undefined ? { width: image.width } : {}), ...(image.height !== undefined ? { height: image.height } : {}) }
  existing.images = [...existing.images, img]
  existing.updatedAt = nowIso()
  return existing
}

export function removeProductImage(store: ProductStore, id: string, imageId: string): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  const before = existing.images.length
  existing.images = existing.images.filter((i) => i.id !== imageId)
  if (existing.images.length === before) throw new NotFoundError('Image', imageId)
  existing.updatedAt = nowIso()
  return existing
}

export function addProductVariant(store: ProductStore, id: string, variant: { sku: string; name: string; optionValues: Record<string, string>; price: number; inventory?: number }): Product {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (existing.variants.length >= PRODUCTS_CONFIG.maxVariantCount) throw new ValidationError(`Max ${PRODUCTS_CONFIG.maxVariantCount} variants`, 'variants')
  if (!variant.sku) throw new ValidationError('Variant SKU is required', 'sku')
  if (typeof variant.price !== 'number' || variant.price < 0) throw new ValidationError('Variant price must be non-negative', 'price')
  const v = { id: generateId('var'), productId: id, sku: variant.sku, name: variant.name, optionValues: { ...variant.optionValues }, price: variant.price, inventory: variant.inventory ?? 0, images: [] }
  existing.variants = [...existing.variants, v]
  existing.updatedAt = nowIso()
  return existing
}

export function deleteProduct(store: ProductStore, id: string): void {
  const existing = getProductById(store, id)
  if (!existing) throw new NotFoundError('Product', id)
  if (existing.status === 'active' || existing.status === 'out_of_stock') throw new ConflictError('Active or out-of-stock products must be archived or discontinued before deletion', 'status')
  store.products.delete(id)
  appendAudit(store, 'products.product_deleted', { id, sku: existing.sku })
}

export function bulkArchive(store: ProductStore, ids: string[]): number {
  let count = 0
  for (const id of ids) {
    try { archiveProduct(store, id); count += 1 } catch { /* skip */ }
  }
  return count
}

export function bulkActivate(store: ProductStore, ids: string[]): number {
  let count = 0
  for (const id of ids) {
    try { activateProduct(store, id); count += 1 } catch { /* skip */ }
  }
  return count
}

export function getProductStats(store: ProductStore) {
  const products = listAllProducts(store)
  const totalVariants = products.reduce((s, p) => s + p.variants.length, 0)
  const totalInventory = products.reduce((s, p) => s + p.inventory.quantity, 0)
  const totalValue = products.reduce((s, p) => s + p.price * p.inventory.quantity, 0)
  const lowStockCount = products.filter((p) => p.inventory.trackInventory && p.inventory.available > 0 && p.inventory.available <= p.inventory.lowStockThreshold).length
  const outOfStockCount = products.filter((p) => p.inventory.trackInventory && p.inventory.available === 0).length
  const byStatus = PRODUCTS_CONFIG.statuses.reduce<Record<string, number>>((acc, s) => { acc[s] = products.filter((p) => p.status === s).length; return acc }, {})
  const byType = PRODUCTS_CONFIG.types.reduce<Record<string, number>>((acc, t) => { acc[t] = products.filter((p) => p.type === t).length; return acc }, {})
  const byVisibility = PRODUCTS_CONFIG.visibilities.reduce<Record<string, number>>((acc, v) => { acc[v] = products.filter((p) => p.visibility === v).length; return acc }, {})
  return {
    totalProducts: products.length,
    totalVariants,
    totalInventory,
    totalValue,
    byStatus,
    byType,
    byVisibility,
    lowStockCount,
    outOfStockCount,
    activeCount: byStatus['active'] ?? 0,
    draftCount: byStatus['draft'] ?? 0,
    archivedCount: byStatus['archived'] ?? 0,
  }
}
