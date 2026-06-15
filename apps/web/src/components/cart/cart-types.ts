export interface CartItemImage {
  src: string
  alt: string
  width?: number
  height?: number
}

export interface CartItemVariant {
  id: string
  label: string
  value: string
  swatch?: string
}

export interface CartItemPrice {
  amount: number
  currency: string
  formatted?: string
}

export interface CartItem {
  id: string
  productId: string
  variantId: string
  slug: string
  href: string
  name: string
  brand: string
  image: CartItemImage
  price: CartItemPrice
  compareAtPrice?: CartItemPrice
  quantity: number
  variant: CartItemVariant
  additionalVariants: CartItemVariant[]
  addedAt: string
  note?: string
  inStock: boolean
  lowStock?: boolean
  availableCount?: number
  maxQuantityPerOrder?: number
  vendor?: string
  categories?: string[]
}

export interface CartItemInput {
  productId: string
  variantId: string
  slug: string
  href: string
  name: string
  brand: string
  image: CartItemImage
  price: CartItemPrice
  compareAtPrice?: CartItemPrice
  quantity?: number
  variant: CartItemVariant
  additionalVariants?: CartItemVariant[]
  note?: string
  inStock?: boolean
  lowStock?: boolean
  availableCount?: number
  maxQuantityPerOrder?: number
  vendor?: string
  categories?: string[]
}

export interface CartLine {
  lineId: string
  productId: string
  variantId: string
  name: string
  brand: string
  image: CartItemImage
  price: CartItemPrice
  compareAtPrice?: CartItemPrice
  quantity: number
  variant: CartItemVariant
  lineTotal: CartItemPrice
  originalLineTotal: CartItemPrice
  inStock: boolean
  availableCount?: number
  href: string
}

export interface CartDiscount {
  code: string
  label: string
  amount: CartItemPrice
  type: 'percentage' | 'fixed'
  value: number
}

export interface CartSummary {
  itemCount: number
  uniqueItemCount: number
  subtotal: CartItemPrice
  compareAtSubtotal: CartItemPrice
  savings: CartItemPrice
  discount?: CartDiscount
  discountTotal?: CartItemPrice
  shipping?: CartItemPrice
  shippingFree?: boolean
  shippingLabel?: string
  tax?: CartItemPrice
  taxLabel?: string
  estimatedTotal: CartItemPrice
  currency: string
  freeShippingThreshold?: CartItemPrice
  amountToFreeShipping?: CartItemPrice
}

export interface CartShippingPolicy {
  threshold?: number
  amount: number
  currency: string
  free: boolean
  label?: string
}

export interface CartTaxPolicy {
  rate: number
  label?: string
}

export type CartSort = 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'quantity'
