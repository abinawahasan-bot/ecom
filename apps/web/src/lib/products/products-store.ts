import type { Product, ProductStore } from './products-types'

export function createProductsStore(): ProductStore { return { products: new Map(), sequence: 0, auditLog: [] } }
export function getProductById(store: ProductStore, id: string): Product | undefined { return store.products.get(id) }
export function getProductBySku(store: ProductStore, sku: string): Product | undefined { for (const p of store.products.values()) if (p.sku === sku) return p; return undefined }
export function getProductBySlug(store: ProductStore, slug: string): Product | undefined { for (const p of store.products.values()) if (p.slug === slug) return p; return undefined }
export function listAllProducts(store: ProductStore): Product[] { return Array.from(store.products.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }
export function listProductsByStatus(store: ProductStore, status: string): Product[] { return listAllProducts(store).filter((p) => p.status === status) }
export function listProductsByCategory(store: ProductStore, category: string): Product[] { return listAllProducts(store).filter((p) => p.categories.includes(category)) }
export function listProductsByTag(store: ProductStore, tag: string): Product[] { return listAllProducts(store).filter((p) => p.tags.includes(tag)) }
export function listProductsByVendor(store: ProductStore, vendor: string): Product[] { return listAllProducts(store).filter((p) => p.vendor === vendor) }
export function nextSequence(store: ProductStore): number { store.sequence += 1; return store.sequence }
export function appendAudit(store: ProductStore, action: string, payload: Record<string, string | number | boolean | undefined>): void { store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, action, payload, occurredAt: new Date().toISOString() }) }
