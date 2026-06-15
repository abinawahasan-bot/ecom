export type ProductStatus = 'draft' | 'active' | 'archived' | 'out_of_stock' | 'discontinued'
export type ProductVisibility = 'visible' | 'hidden' | 'catalog_only' | 'search_only'
export type ProductType = 'physical' | 'digital' | 'bundle' | 'subscription' | 'service'
export type ProductImagePosition = number

export interface ProductImage {
  id: string
  url: string
  altText: string
  position: number
  width?: number
  height?: number
}

export interface ProductVariant {
  id: string
  productId: string
  sku: string
  name: string
  optionValues: Record<string, string>
  price: number
  compareAtPrice?: number
  costPrice?: number
  weight?: number
  inventory: number
  images: string[]
}

export interface ProductInventory {
  quantity: number
  reserved: number
  available: number
  lowStockThreshold: number
  trackInventory: boolean
  allowBackorder: boolean
}

export interface ProductDimensions {
  length?: number
  width?: number
  height?: number
  unit: 'cm' | 'in'
}

export interface ProductSeo {
  title?: string
  description?: string
  keywords: string[]
  slug: string
}

export interface Product {
  id: string
  sku: string
  name: string
  slug: string
  description: string
  shortDescription: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  currency: string
  status: ProductStatus
  visibility: ProductVisibility
  type: ProductType
  categories: string[]
  tags: string[]
  images: ProductImage[]
  variants: ProductVariant[]
  inventory: ProductInventory
  weight?: number
  dimensions?: ProductDimensions
  seo: ProductSeo
  attributes: Record<string, string | number | boolean>
  relatedProducts: string[]
  vendor: string
  taxable: boolean
  createdAt: string
  updatedAt: string
  publishedAt?: string
  archivedAt?: string
}

export interface ProductStore {
  products: Map<string, Product>
  sequence: number
  auditLog: Array<{ id: string; action: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }>
}

export interface ProductStats {
  totalProducts: number
  totalVariants: number
  totalInventory: number
  totalValue: number
  byStatus: Record<string, number>
  byType: Record<string, number>
  byVisibility: Record<string, number>
  lowStockCount: number
  outOfStockCount: number
  activeCount: number
  draftCount: number
  archivedCount: number
}
