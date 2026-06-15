export interface SeoMeta {
  title: string
  description: string
  keywords: string[]
  canonicalUrl?: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  ogType?: 'website' | 'article' | 'product' | 'profile'
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player'
  twitterSite?: string
  noindex?: boolean
  nofollow?: boolean
  hreflang?: HreflangTag[]
}

export interface HreflangTag {
  locale: string
  url: string
}

export interface JsonLdProduct {
  type: 'product'
  id: string
  name: string
  description: string
  image: string[]
  sku: string
  mpn?: string
  brand?: string
  price: number
  currency: string
  availability: 'InStock' | 'OutOfStock' | 'PreOrder'
  reviewCount?: number
  ratingValue?: number
  url: string
}

export interface JsonLdArticle {
  type: 'article'
  id: string
  headline: string
  description: string
  image: string
  datePublished: string
  dateModified: string
  author: string
  publisher: string
  publisherLogo?: string
  url: string
}

export interface JsonLdBreadcrumb {
  type: 'breadcrumb'
  items: Array<{ name: string; url: string }>
}

export interface JsonLdOrganization {
  type: 'organization'
  name: string
  logo?: string
  url: string
  sameAs?: string[]
  contactPoint?: { telephone: string; contactType: string }
}

export interface JsonLdWebsite {
  type: 'website'
  name: string
  url: string
  description: string
  searchAction?: { target: string; queryParam: string }
}

export type JsonLdEntry = JsonLdProduct | JsonLdArticle | JsonLdBreadcrumb | JsonLdOrganization | JsonLdWebsite

export interface SeoAuditResult {
  url: string
  score: number
  checks: SeoCheck[]
  warnings: number
  errors: number
}

export interface SeoCheck {
  name: string
  status: 'pass' | 'warn' | 'fail'
  message: string
  suggestion?: string
}

export interface Redirect {
  id: string
  source: string
  target: string
  type: 301 | 302
  wildcard: boolean
  active: boolean
  count: number
  createdAt: string
  updatedAt: string
}

export interface SeoStore {
  redirects: Map<string, Redirect>
  redirectSequence: number
  auditResults: Map<string, SeoAuditResult>
  auditSequence: number
}

export interface SeoRouteStore {
  redirects: Map<string, Redirect>
  redirectSequence: number
}
