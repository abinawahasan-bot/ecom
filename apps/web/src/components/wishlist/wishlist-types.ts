export interface WishlistItemImage {
  src: string
  alt: string
  width?: number
  height?: number
}

export interface WishlistItemVariant {
  id: string
  label: string
  value: string
  swatch?: string
}

export interface WishlistItem {
  id: string
  productId: string
  slug: string
  href: string
  name: string
  brand: string
  image: WishlistItemImage
  price: {
    amount: number
    currency: string
    formatted?: string
  }
  compareAtPrice?: {
    amount: number
    currency: string
    formatted?: string
  }
  variants: WishlistItemVariant[]
  addedAt: string
  note?: string
  inStock: boolean
  lowStock?: boolean
  availableCount?: number
  categories: string[]
}

export interface WishlistItemInput {
  productId: string
  slug: string
  href: string
  name: string
  brand: string
  image: WishlistItemImage
  price: WishlistItem['price']
  compareAtPrice?: WishlistItem['compareAtPrice']
  variants: WishlistItemVariant[]
  note?: string
  inStock?: boolean
  lowStock?: boolean
  availableCount?: number
  categories?: string[]
}

export interface WishlistShareLink {
  url: string
  createdAt: string
  expiresAt?: string
}

export interface WishlistShareOptions {
  url: string
  title: string
  description?: string
  emailSubject?: string
  emailBody?: string
}

export type WishlistSort = 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'stock'
