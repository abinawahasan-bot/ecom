import type { Product, ProductImage, ProductInventory, ProductStore, ProductVariant } from '@/lib/products'
import { PRODUCTS_CONFIG } from '@/lib/products'

const defaultInventory = (qty: number = 50): ProductInventory => ({ quantity: qty, reserved: 0, available: qty, lowStockThreshold: 10, trackInventory: true, allowBackorder: false })

function buildImage(overrides: Partial<ProductImage> = {}): ProductImage {
  return { id: 'i1', url: 'https://cdn.example.com/p1.jpg', altText: 'Front', position: 0, ...overrides }
}

function buildVariant(overrides: Partial<ProductVariant> = {}): ProductVariant {
  return { id: 'v1', productId: 'p1', sku: 'P1-S', name: 'Small', optionValues: { size: 'S' }, price: 80, inventory: 10, images: [], ...overrides }
}

export function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1', sku: 'SKU-001', name: 'Meridian Wool Sweater', slug: 'meridian-wool-sweater',
    description: 'Soft, durable merino wool.', shortDescription: 'Premium merino sweater',
    price: 180, compareAtPrice: 220, costPrice: 90, currency: 'USD',
    status: 'active', visibility: 'visible', type: 'physical',
    categories: ['sweaters', 'knitwear'], tags: ['new', 'sustainable'],
    images: [buildImage()], variants: [buildVariant()],
    inventory: defaultInventory(50),
    weight: 0.5,
    seo: { title: 'Meridian Wool Sweater', description: 'Buy premium merino', keywords: ['wool', 'merino'], slug: 'meridian-wool-sweater' },
    attributes: { material: 'wool', color: 'navy' },
    relatedProducts: [],
    vendor: 'Meridian', taxable: true,
    createdAt: '2025-01-01T10:00:00.000Z', updatedAt: '2025-01-02T10:00:00.000Z', publishedAt: '2025-01-01T11:00:00.000Z',
    ...overrides,
  }
}

export function buildProductSeed(): Product[] {
  return [
    buildProduct({ id: 'p1', sku: 'SKU-001', name: 'Wool Sweater', status: 'active', price: 180, categories: ['sweaters'], tags: ['new'] }),
    buildProduct({ id: 'p2', sku: 'SKU-002', name: 'Linen Shirt', status: 'active', price: 120, categories: ['shirts'], tags: ['summer'] }),
    buildProduct({ id: 'p3', sku: 'SKU-003', name: 'Leather Belt', status: 'draft', price: 60, categories: ['accessories'], tags: [] }),
    buildProduct({ id: 'p4', sku: 'SKU-004', name: 'Silk Scarf', status: 'active', price: 90, categories: ['accessories'], tags: ['sale'] }),
    buildProduct({ id: 'p5', sku: 'SKU-005', name: 'Wool Coat', status: 'archived', price: 450, categories: ['outerwear'], tags: [] }),
    buildProduct({ id: 'p6', sku: 'SKU-006', name: 'Cotton T-Shirt', status: 'active', price: 35, categories: ['shirts'], tags: ['basic'] }),
    buildProduct({ id: 'p7', sku: 'SKU-007', name: 'Cashmere Beanie', status: 'out_of_stock', price: 75, categories: ['accessories'], tags: [] }),
    buildProduct({ id: 'p8', sku: 'SKU-008', name: 'Wool Trousers', status: 'active', price: 220, categories: ['pants'], tags: ['new'] }),
  ]
}

export function buildProductStore(overrides: Partial<ProductStore> = {}): ProductStore {
  return { products: new Map(), sequence: 0, auditLog: [], ...overrides }
}

export const PRODUCTS_UI_CONFIG = {
  statuses: PRODUCTS_CONFIG.statuses,
  visibilities: PRODUCTS_CONFIG.visibilities,
  types: PRODUCTS_CONFIG.types,
}
