export type StaticPageStatus = 'draft' | 'published' | 'archived'
export type StaticPageTemplate = 'about' | 'contact' | 'terms' | 'privacy' | 'cookies' | 'accessibility' | 'shipping' | 'returns' | 'payment' | 'warranty' | 'careers' | 'press' | 'stores' | 'sustainability' | 'loyalty' | 'gift_cards' | 'size_guide' | 'custom'
export type StaticPageSectionType = 'header' | 'hero' | 'body' | 'rich_text' | 'image' | 'video' | 'cta' | 'form' | 'faq' | 'testimonial' | 'stats' | 'team' | 'locations' | 'press_release' | 'gallery'

export interface StaticPageSection {
  id: string
  type: StaticPageSectionType
  title: string
  body: string
  ctaLabel?: string
  ctaUrl?: string
  imageUrl?: string
  imageAlt?: string
  videoUrl?: string
  metadata: Record<string, string>
  order: number
}

export interface StaticPage {
  id: string
  pageNumber: string
  slug: string
  title: string
  excerpt: string
  content: string
  status: StaticPageStatus
  template: StaticPageTemplate
  sections: StaticPageSection[]
  authorEmail: string
  viewCount: number
  shareCount: number
  searchKeywords: string[]
  seoTitle: string
  seoDescription: string
  seoKeywords: string[]
  canonicalUrl?: string
  ogImageUrl?: string
  parentId?: string
  relatedPageIds: string[]
  availableLocales: string[]
  createdAt: string
  updatedAt: string
  publishedAt?: string
  archivedAt?: string
  scheduledFor?: string
}

export interface StaticPageStore {
  pages: Map<string, StaticPage>
  sequence: number
  auditLog: { id: string; type: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }[]
}

export interface CreateStaticPageInput {
  slug: string
  title: string
  excerpt: string
  content: string
  template: StaticPageTemplate
  sections?: StaticPageSection[]
  authorEmail: string
  searchKeywords?: string[]
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string[]
  canonicalUrl?: string
  ogImageUrl?: string
  parentId?: string
  relatedPageIds?: string[]
  availableLocales?: string[]
  status?: StaticPageStatus
  scheduledFor?: string
}

export interface UpdateStaticPageInput {
  slug?: string
  title?: string
  excerpt?: string
  content?: string
  template?: StaticPageTemplate
  sections?: StaticPageSection[]
  searchKeywords?: string[]
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string[]
  canonicalUrl?: string
  ogImageUrl?: string
  parentId?: string
  relatedPageIds?: string[]
  availableLocales?: string[]
  scheduledFor?: string
}
