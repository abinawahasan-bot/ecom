import type { ProductGalleryImage } from './product-gallery'
import type { ProductVariantGroup } from './variant-selection'

export interface ProductSpec {
  label: string
  value: string
  group?: string
}

export interface ProductBreadcrumb {
  label: string
  href: string
}

export interface ProductPrice {
  amount: number
  currency: string
  formatted?: string
}

export interface ProductSustainabilityTag {
  label: string
  icon?: 'leaf' | 'recycle' | 'ruler' | 'water' | 'sun' | 'check'
}

export interface ProductShippingNotice {
  label: string
  detail: string
  icon?: 'truck' | 'box' | 'plane' | 'calendar' | 'globe'
}

export interface ProductAccordionItem {
  id: string
  title: string
  content: React.ReactNode
  defaultOpen?: boolean
}

export interface ProductDetailData {
  id: string
  slug: string
  name: string
  brand: string
  category: string
  sku: string
  rating: { value: number; count: number }
  price: ProductPrice
  compareAtPrice?: ProductPrice
  currency: string
  shortDescription: string
  longDescription: React.ReactNode
  highlights: string[]
  images: ProductGalleryImage[]
  variants: ProductVariantGroup[]
  specs: ProductSpec[]
  accordions: ProductAccordionItem[]
  breadcrumbs: ProductBreadcrumb[]
  sustainability: ProductSustainabilityTag[]
  shipping: ProductShippingNotice[]
  inStock: boolean
  lowStockThreshold?: number
  availableCount?: number
  categoryTags: string[]
  releaseDate?: string
  fitNotes?: string
  careInstructions?: string[]
  collectionIds?: string[]
}

export interface CompleteProductProps {
  product: ProductDetailData
  onAddToCart?: (data: { productId: string; selections: { groupId: string; optionId: string }[]; quantity: number }) => void
  onAddToWishlist?: (productId: string) => void
  onVariantChange?: (selections: { groupId: string; optionId: string }[]) => void
  inWishlist?: boolean
  quantity?: number
  onQuantityChange?: (q: number) => void
  addingToCart?: boolean
  recentlyViewed?: { id: string; name: string; href: string; image: { src: string; alt: string } }[]
  className?: string
  relatedProducts?: { id: string; name: string; href: string; image: { src: string; alt: string }; price: ProductPrice }[]
  showShippingCalculator?: boolean
  socialShare?: {
    url: string
    title: string
    enabledChannels: ('facebook' | 'twitter' | 'pinterest' | 'email')[]
  }
}
