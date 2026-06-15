import { RECOMMENDATION_CONFIG } from './recommendation-config'
import type {
  CrossSellRule,
  CustomerInteraction,
  ProductCatalog,
  ProductCategory,
  RecommendationContext,
  RecommendationPlacement,
  RecommendationStrategy,
  UpsellRule,
  CustomerSegment,
} from './recommendation-types'

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

export function generateCode(prefix: string, length: number = 8): string {
  let code = `${prefix}-`
  for (let i = 0; i < length; i++) {
    code += ALPHANUMERIC[Math.floor(Math.random() * ALPHANUMERIC.length)]
  }
  return code
}

export function isValidCurrency(currency: string): currency is 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD' {
  return ['USD', 'EUR', 'GBP', 'JPY', 'IDR', 'AUD', 'CAD', 'SGD'].includes(currency)
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function addMinutesIso(iso: string, minutes: number): string {
  const date = new Date(iso)
  date.setMinutes(date.getMinutes() + minutes)
  return date.toISOString()
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime()
  const to = new Date(toIso).getTime()
  return Math.floor((to - from) / (1000 * 60 * 60 * 24))
}

export function isWithinWindow(iso: string, windowDays: number, nowIso: string): boolean {
  return daysBetween(iso, nowIso) <= windowDays
}

export function formatPrice(price: number, currency: string): string {
  return `${currency} ${price.toFixed(2)}`
}

export function formatPriceDelta(delta: number, currency: string): string {
  const sign = delta >= 0 ? '+' : '-'
  return `${sign}${currency} ${Math.abs(delta).toFixed(2)}`
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function isValidStrategy(s: string): s is RecommendationStrategy {
  return [
    'collaborative_filtering',
    'content_based',
    'trending',
    'best_selling',
    'new_arrivals',
    'frequently_bought_together',
    'customers_also_viewed',
    'personalized',
    'hybrid',
  ].includes(s)
}

export function isValidContext(c: string): c is RecommendationContext {
  return [
    'homepage',
    'product_detail',
    'cart',
    'checkout',
    'search_results',
    'category_page',
    'email',
    'post_purchase',
    'abandoned_cart',
  ].includes(c)
}

export function isValidPlacement(p: string): p is RecommendationPlacement {
  return [
    'homepage_hero',
    'homepage_personalized',
    'homepage_trending',
    'homepage_new_arrivals',
    'product_detail_cross_sell',
    'product_detail_upsell',
    'product_detail_related',
    'cart_cross_sell',
    'cart_upsell',
    'checkout_last_chance',
    'search_related',
    'category_top_sellers',
    'email_cross_sell',
    'email_recommendations',
  ].includes(p)
}

export function isValidCategory(c: string): c is ProductCategory {
  return [
    'apparel',
    'footwear',
    'accessories',
    'outerwear',
    'denim',
    'knitwear',
    'shirts',
    'tees',
    'headwear',
    'bags',
    'lifestyle',
  ].includes(c)
}

export function isValidCrossSellRule(r: string): r is CrossSellRule {
  return [
    'frequently_bought_together',
    'complementary_category',
    'customers_also_bought',
    'category_affinity',
    'bundle_suggestion',
  ].includes(r)
}

export function isValidUpsellRule(r: string): r is UpsellRule {
  return [
    'price_tier_upgrade',
    'premium_variant',
    'larger_size',
    'extended_warranty',
    'accessory_addon',
    'bundle_upgrade',
    'free_shipping_threshold',
    'loyalty_tier_unlock',
  ].includes(r)
}

export function defaultWeightForType(type: CustomerInteraction['type']): number {
  switch (type) {
    case 'view':
      return RECOMMENDATION_CONFIG.defaultViewWeight
    case 'add_to_cart':
      return RECOMMENDATION_CONFIG.defaultAddToCartWeight
    case 'remove_from_cart':
      return -RECOMMENDATION_CONFIG.defaultAddToCartWeight * 0.5
    case 'purchase':
      return RECOMMENDATION_CONFIG.defaultPurchaseWeight
    case 'wishlist':
      return RECOMMENDATION_CONFIG.defaultWishlistWeight
    case 'review':
      return RECOMMENDATION_CONFIG.defaultReviewWeight
    case 'search_click':
      return RECOMMENDATION_CONFIG.defaultClickWeight
    case 'refund':
      return RECOMMENDATION_CONFIG.defaultRefundWeight
  }
}

export function formatStrategy(s: RecommendationStrategy): string {
  const map: Record<RecommendationStrategy, string> = {
    collaborative_filtering: 'Collaborative filtering',
    content_based: 'Content based',
    trending: 'Trending now',
    best_selling: 'Best selling',
    new_arrivals: 'New arrivals',
    frequently_bought_together: 'Frequently bought together',
    customers_also_viewed: 'Customers also viewed',
    personalized: 'Personalized for you',
    hybrid: 'Hybrid mix',
  }
  return map[s]
}

export function strategyTone(s: RecommendationStrategy): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  const map: Record<RecommendationStrategy, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
    collaborative_filtering: 'info',
    content_based: 'neutral',
    trending: 'warning',
    best_selling: 'success',
    new_arrivals: 'info',
    frequently_bought_together: 'success',
    customers_also_viewed: 'neutral',
    personalized: 'success',
    hybrid: 'info',
  }
  return map[s]
}

export function formatContext(c: RecommendationContext): string {
  const map: Record<RecommendationContext, string> = {
    homepage: 'Homepage',
    product_detail: 'Product detail',
    cart: 'Cart',
    checkout: 'Checkout',
    search_results: 'Search results',
    category_page: 'Category page',
    email: 'Email',
    post_purchase: 'Post-purchase',
    abandoned_cart: 'Abandoned cart',
  }
  return map[c]
}

export function formatPlacement(p: RecommendationPlacement): string {
  const map: Record<RecommendationPlacement, string> = {
    homepage_hero: 'Homepage hero',
    homepage_personalized: 'Homepage personalized',
    homepage_trending: 'Homepage trending',
    homepage_new_arrivals: 'Homepage new arrivals',
    product_detail_cross_sell: 'Product detail · cross-sell',
    product_detail_upsell: 'Product detail · upsell',
    product_detail_related: 'Product detail · related',
    cart_cross_sell: 'Cart · cross-sell',
    cart_upsell: 'Cart · upsell',
    checkout_last_chance: 'Checkout · last chance',
    search_related: 'Search · related',
    category_top_sellers: 'Category · top sellers',
    email_cross_sell: 'Email · cross-sell',
    email_recommendations: 'Email · recommendations',
  }
  return map[p]
}

export function formatCategory(c: ProductCategory): string {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export function formatCrossSellRule(r: CrossSellRule): string {
  const map: Record<CrossSellRule, string> = {
    frequently_bought_together: 'Frequently bought together',
    complementary_category: 'Complementary category',
    customers_also_bought: 'Customers also bought',
    category_affinity: 'Category affinity',
    bundle_suggestion: 'Bundle suggestion',
  }
  return map[r]
}

export function crossSellRuleTone(r: CrossSellRule): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  const map: Record<CrossSellRule, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
    frequently_bought_together: 'success',
    complementary_category: 'info',
    customers_also_bought: 'info',
    category_affinity: 'neutral',
    bundle_suggestion: 'warning',
  }
  return map[r]
}

export function formatUpsellRule(r: UpsellRule): string {
  const map: Record<UpsellRule, string> = {
    price_tier_upgrade: 'Price tier upgrade',
    premium_variant: 'Premium variant',
    larger_size: 'Larger size',
    extended_warranty: 'Extended warranty',
    accessory_addon: 'Accessory add-on',
    bundle_upgrade: 'Bundle upgrade',
    free_shipping_threshold: 'Free shipping threshold',
    loyalty_tier_unlock: 'Loyalty tier unlock',
  }
  return map[r]
}

export function upsellRuleTone(r: UpsellRule): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  const map: Record<UpsellRule, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
    price_tier_upgrade: 'success',
    premium_variant: 'success',
    larger_size: 'info',
    extended_warranty: 'neutral',
    accessory_addon: 'info',
    bundle_upgrade: 'warning',
    free_shipping_threshold: 'info',
    loyalty_tier_unlock: 'success',
  }
  return map[r]
}

export function formatSegmentTier(t: 'bronze' | 'silver' | 'gold' | 'platinum'): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export function segmentTierTone(t: 'bronze' | 'silver' | 'gold' | 'platinum'): 'neutral' | 'info' | 'warning' | 'success' {
  const map: Record<'bronze' | 'silver' | 'gold' | 'platinum', 'neutral' | 'info' | 'warning' | 'success'> = {
    bronze: 'neutral',
    silver: 'info',
    gold: 'warning',
    platinum: 'success',
  }
  return map[t]
}

export function matchesCategory(product: ProductCatalog, category: ProductCategory): boolean {
  return product.category === category
}

export function matchesBrand(product: ProductCatalog, brand: string): boolean {
  return product.brand === brand
}

export function isActiveProduct(product: ProductCatalog, nowIso: string): boolean {
  if (!product.active) return false
  return new Date(product.launchedAt).getTime() <= new Date(nowIso).getTime()
}

export function isNewArrival(product: ProductCatalog, nowIso: string, windowDays: number = RECOMMENDATION_CONFIG.newArrivalWindowDays): boolean {
  return daysBetween(product.launchedAt, nowIso) <= windowDays
}

export function describeSegment(segment: CustomerSegment): string {
  const count = segment.criteria.length
  return `${segment.name} · ${count} criteria · priority ${segment.priority}`
}

export function summarizeInteractions(interactions: CustomerInteraction[]): {
  views: number
  purchases: number
  addToCarts: number
  reviews: number
  totalWeight: number
  uniqueSkus: number
} {
  const views = interactions.filter((i) => i.type === 'view').length
  const purchases = interactions.filter((i) => i.type === 'purchase').length
  const addToCarts = interactions.filter((i) => i.type === 'add_to_cart').length
  const reviews = interactions.filter((i) => i.type === 'review').length
  const totalWeight = interactions.reduce((sum, i) => sum + i.weight, 0)
  const uniqueSkus = new Set(interactions.map((i) => i.sku)).size
  return { views, purchases, addToCarts, reviews, totalWeight, uniqueSkus }
}

export function priceWithinRange(price: number, min: number, max: number): boolean {
  return price >= min && price <= max
}

export function tierMeetsRequirement(current: 'bronze' | 'silver' | 'gold' | 'platinum', required: 'bronze' | 'silver' | 'gold' | 'platinum'): boolean {
  const order = { bronze: 0, silver: 1, gold: 2, platinum: 3 }
  return order[current] >= order[required]
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    const av = a[i] ?? 0
    const bv = b[i] ?? 0
    dot += av * bv
    normA += av * av
    normB += bv * bv
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

export function jaccardIndex(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0
  const setA = new Set(a)
  const setB = new Set(b)
  const intersection = new Set([...setA].filter((x) => setB.has(x)))
  const union = new Set([...setA, ...setB])
  if (union.size === 0) return 0
  return intersection.size / union.size
}
