export interface Address {
  id: string
  label?: string
  firstName: string
  lastName: string
  company?: string
  street1: string
  street2?: string
  city: string
  region: string
  postalCode: string
  country: string
  countryCode: string
  phone?: string
  isDefault?: boolean
  type?: 'shipping' | 'billing' | 'both'
  deliveryInstructions?: string
}

export interface Country {
  code: string
  name: string
  regions: Region[]
  requiresRegion: boolean
  postalCodePattern?: string
  postalCodeLabel: string
}

export interface Region {
  code: string
  name: string
}

export interface AddressValidation {
  valid: boolean
  errors: AddressValidationError[]
}

export type AddressValidationError =
  | 'firstName_required'
  | 'lastName_required'
  | 'street1_required'
  | 'city_required'
  | 'region_required'
  | 'postalCode_required'
  | 'postalCode_invalid'
  | 'country_required'
  | 'phone_invalid'

export interface ContactInfo {
  email: string
  phone?: string
  marketingOptIn: boolean
  firstName?: string
  lastName?: string
  createAccount: boolean
  password?: string
}

export interface ContactValidation {
  valid: boolean
  errors: ContactValidationError[]
}

export type ContactValidationError =
  | 'email_required'
  | 'email_invalid'
  | 'phone_invalid'
  | 'firstName_required'
  | 'lastName_required'
  | 'password_too_short'

export type CheckoutStep = 'information' | 'shipping' | 'payment' | 'review'
export type CheckoutStatus = 'idle' | 'submitting' | 'error' | 'placed'

export interface ShippingMethod {
  id: string
  name: string
  description: string
  price: number
  currency: string
  carrier: string
  estimatedDaysMin: number
  estimatedDaysMax: number
  free?: boolean
  freeThreshold?: number
  regions?: string[]
  countries?: string[]
  badge?: string
  icon?: string
}

export interface ShippingQuote {
  method: ShippingMethod
  price: number
  currency: string
  estimatedDelivery: string
  free: boolean
  unavailable: boolean
  unavailableReason?: string
}

export interface TaxRate {
  id: string
  label: string
  country: string
  region?: string
  rate: number
  inclusive: boolean
  appliesToShipping: boolean
}

export interface TaxBreakdown {
  lines: TaxLine[]
  total: number
  currency: string
}

export interface TaxLine {
  label: string
  rate: number
  amount: number
  currency: string
  inclusive: boolean
}

export type CouponType = 'percentage' | 'fixed' | 'free_shipping' | 'bogo'

export interface Coupon {
  code: string
  label: string
  description: string
  type: CouponType
  value: number
  minOrderAmount?: number
  maxDiscountAmount?: number
  appliesToShipping: boolean
  appliesToProducts?: string[]
  appliesToCategories?: string[]
  expiresAt?: string
  startsAt?: string
  usageLimit?: number
  usagePerCustomer?: number
  usedCount?: number
  firstOrderOnly?: boolean
  active: boolean
  badge?: string
}

export interface CouponValidation {
  valid: boolean
  reason?: CouponInvalidReason
  message?: string
  coupon?: Coupon
}

export type CouponInvalidReason =
  | 'not_found'
  | 'inactive'
  | 'expired'
  | 'not_started'
  | 'usage_limit_reached'
  | 'min_order_not_met'
  | 'product_not_eligible'
  | 'category_not_eligible'
  | 'first_order_only'

export interface CouponDiscount {
  coupon: Coupon
  amount: number
  currency: string
  freeShipping: boolean
  appliesToProducts: boolean
  label: string
}

export type PaymentMethodKind =
  | 'card'
  | 'paypal'
  | 'apple_pay'
  | 'google_pay'
  | 'klarna'
  | 'bank_transfer'

export interface PaymentMethod {
  id: string
  kind: PaymentMethodKind
  name: string
  description: string
  icon: string
  available: boolean
  processingFee?: number
  processingFeeCurrency?: string
}

export interface OrderTotals {
  subtotal: number
  savings: number
  discount: number
  shipping: number
  tax: number
  total: number
  currency: string
}

export interface OrderItem {
  productId: string
  variantId: string
  slug: string
  href: string
  name: string
  brand: string
  image: { src: string; alt: string }
  price: number
  compareAtPrice?: number
  quantity: number
  variant: { id: string; label: string; value: string }
  lineTotal: number
}

export interface Order {
  id: string
  number: string
  status: 'cart' | 'pending' | 'paid' | 'fulfilled' | 'cancelled'
  items: OrderItem[]
  contact: ContactInfo
  shippingAddress: Address
  billingAddress?: Address
  shippingMethod: ShippingMethod
  paymentMethod: PaymentMethod
  totals: OrderTotals
  couponCode?: string
  notes?: string
  createdAt: string
  updatedAt: string
  placedAt?: string
  trackingNumber?: string
}

export interface OrderSummary {
  order: Order
  itemCount: number
  estimatedDelivery: string
}

export type AddressFieldKey =
  | 'firstName'
  | 'lastName'
  | 'company'
  | 'street1'
  | 'street2'
  | 'city'
  | 'region'
  | 'postalCode'
  | 'country'
  | 'countryCode'
  | 'phone'
  | 'label'
  | 'deliveryInstructions'

export interface AddressFieldDef {
  key: AddressFieldKey
  label: string
  required: boolean
  type: 'text' | 'tel' | 'email' | 'select'
  autoComplete?: string
  placeholder?: string
  maxLength?: number
}
