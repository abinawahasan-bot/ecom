import type { Product, ProductImage, ProductInventory, ProductStatus, ProductStore, ProductType, ProductVariant, ProductVisibility } from '@/lib/products'
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatStatus, formatType, formatVisibility } from '@/lib/products'

export type { Product, ProductImage, ProductInventory, ProductStatus, ProductStore, ProductType, ProductVariant, ProductVisibility }

export interface ProductImageView extends ProductImage {
  positionLabel: string
  formattedDimensions: string
}

export function toProductImageView(i: ProductImage): ProductImageView {
  const dims = i.width && i.height ? `${i.width}×${i.height}` : '—'
  return { ...i, positionLabel: `#${i.position + 1}`, formattedDimensions: dims }
}

export interface ProductVariantView extends ProductVariant {
  formattedPrice: string
  formattedInventory: string
  inStock: boolean
}

export function toProductVariantView(v: ProductVariant): ProductVariantView {
  return { ...v, formattedPrice: formatCurrency(v.price), formattedInventory: formatNumber(v.inventory), inStock: v.inventory > 0 }
}

export interface ProductView extends Product {
  statusLabel: string
  visibilityLabel: string
  typeLabel: string
  formattedPrice: string
  formattedCompareAtPrice: string
  formattedCostPrice: string
  formattedTotalInventory: string
  formattedDate: string
  statusTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  visibilityTone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  inStock: boolean
  outOfStock: boolean
  lowStock: boolean
  categoryList: string
  tagList: string
  imageViews: ProductImageView[]
  variantViews: ProductVariantView[]
  primaryImage: ProductImage | null
  onSale: boolean
  margin: number
  formattedMargin: string
}

const statusToneMap: Record<ProductStatus, ProductView['statusTone']> = {
  draft: 'neutral', active: 'success', archived: 'warning', out_of_stock: 'warning', discontinued: 'danger',
}
const visibilityToneMap: Record<ProductVisibility, ProductView['visibilityTone']> = {
  visible: 'success', hidden: 'warning', catalog_only: 'info', search_only: 'info',
}

export function toProductView(p: Product): ProductView {
  const onSale = p.compareAtPrice !== undefined && p.compareAtPrice > p.price
  const margin = p.costPrice !== undefined ? p.price - p.costPrice : 0
  const sortedImages = [...p.images].sort((a, b) => a.position - b.position)
  return {
    ...p,
    categories: [...p.categories],
    tags: [...p.tags],
    images: p.images.map((i) => ({ ...i })),
    variants: p.variants.map((v) => ({ ...v, optionValues: { ...v.optionValues } })),
    inventory: { ...p.inventory },
    seo: { ...p.seo, keywords: [...p.seo.keywords] },
    attributes: { ...p.attributes },
    relatedProducts: [...p.relatedProducts],
    statusLabel: formatStatus(p.status),
    visibilityLabel: formatVisibility(p.visibility),
    typeLabel: formatType(p.type),
    formattedPrice: formatCurrency(p.price, p.currency),
    formattedCompareAtPrice: p.compareAtPrice !== undefined ? formatCurrency(p.compareAtPrice, p.currency) : '—',
    formattedCostPrice: p.costPrice !== undefined ? formatCurrency(p.costPrice, p.currency) : '—',
    formattedTotalInventory: formatNumber(p.inventory.quantity),
    formattedDate: formatDate(p.createdAt),
    statusTone: statusToneMap[p.status],
    visibilityTone: visibilityToneMap[p.visibility],
    inStock: p.inventory.available > 0,
    outOfStock: p.inventory.trackInventory && p.inventory.available === 0,
    lowStock: p.inventory.trackInventory && p.inventory.available > 0 && p.inventory.available <= p.inventory.lowStockThreshold,
    categoryList: p.categories.join(', '),
    tagList: p.tags.join(', '),
    imageViews: sortedImages.map(toProductImageView),
    variantViews: p.variants.map(toProductVariantView),
    primaryImage: sortedImages[0] ?? null,
    onSale,
    margin,
    formattedMargin: formatCurrency(margin, p.currency),
  }
}

export interface ProductSummary {
  totalProducts: number
  activeCount: number
  draftCount: number
  archivedCount: number
  totalVariants: number
  totalInventory: number
  formattedTotalInventory: string
  totalValue: number
  formattedTotalValue: string
  lowStockCount: number
  outOfStockCount: number
  summary: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
}

export function buildProductSummary(stats: { totalProducts: number; totalVariants: number; totalInventory: number; totalValue: number; activeCount: number; draftCount: number; archivedCount: number; lowStockCount: number; outOfStockCount: number }): ProductSummary {
  const tone: ProductSummary['tone'] = stats.totalProducts > 0 ? (stats.outOfStockCount > 0 ? 'warning' : 'success') : 'neutral'
  return {
    totalProducts: stats.totalProducts,
    activeCount: stats.activeCount,
    draftCount: stats.draftCount,
    archivedCount: stats.archivedCount,
    totalVariants: stats.totalVariants,
    totalInventory: stats.totalInventory,
    formattedTotalInventory: formatNumber(stats.totalInventory),
    totalValue: stats.totalValue,
    formattedTotalValue: formatCurrency(stats.totalValue),
    lowStockCount: stats.lowStockCount,
    outOfStockCount: stats.outOfStockCount,
    summary: `${stats.totalProducts} products · ${formatNumber(stats.totalInventory)} units · ${formatCurrency(stats.totalValue)} value · ${stats.activeCount} active · ${stats.draftCount} draft · ${stats.lowStockCount} low stock`,
    tone,
  }
}

export function buildProductActions(p: ProductView): Array<{ key: string; label: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }> {
  const actions: Array<{ key: string; label: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }> = []
  if (p.status === 'draft') {
    actions.push({ key: 'activate', label: 'Activate', tone: 'success' })
    actions.push({ key: 'archive', label: 'Archive', tone: 'warning' })
  } else if (p.status === 'active') {
    actions.push({ key: 'archive', label: 'Archive', tone: 'warning' })
    actions.push({ key: 'outOfStock', label: 'Mark Out of Stock', tone: 'warning' })
    actions.push({ key: 'discontinue', label: 'Discontinue', tone: 'danger' })
  } else if (p.status === 'out_of_stock') {
    actions.push({ key: 'activate', label: 'Reactivate', tone: 'success' })
    actions.push({ key: 'discontinue', label: 'Discontinue', tone: 'danger' })
  } else if (p.status === 'archived') {
    actions.push({ key: 'activate', label: 'Restore', tone: 'success' })
    actions.push({ key: 'unpublish', label: 'To Draft', tone: 'info' })
  }
  return actions
}

export { formatCurrency, formatDate, formatDateTime, formatNumber, formatStatus, formatType, formatVisibility }
