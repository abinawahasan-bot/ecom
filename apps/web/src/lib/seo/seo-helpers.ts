import { SEO_CONFIG } from './seo-config'
import type { SeoMeta, JsonLdEntry, JsonLdProduct, JsonLdArticle, JsonLdBreadcrumb, JsonLdOrganization, JsonLdWebsite, SeoAuditResult, SeoCheck, Redirect } from './seo-types'
import { siteConfig } from '@/lib/config'

export function generateId(): string {
  return `seo_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export function validateMeta(field: 'title' | 'description' | 'keywords', value: string | string[]): string | null {
  if (field === 'title' && typeof value === 'string' && value.length > SEO_CONFIG.maxTitleLength) {
    return `Title is ${value.length} chars (max ${SEO_CONFIG.maxTitleLength})`
  }
  if (field === 'description' && typeof value === 'string' && value.length > SEO_CONFIG.maxDescriptionLength) {
    return `Description is ${value.length} chars (max ${SEO_CONFIG.maxDescriptionLength})`
  }
  if (field === 'keywords' && Array.isArray(value) && value.length > SEO_CONFIG.maxKeywords) {
    return `Keywords count is ${value.length} (max ${SEO_CONFIG.maxKeywords})`
  }
  return null
}

export function buildMetaTags(meta: SeoMeta): Record<string, string> {
  const tags: Record<string, string> = {
    title: meta.title,
    description: meta.description,
  }

  if (meta.keywords.length > 0) tags.keywords = meta.keywords.join(', ')
  if (meta.canonicalUrl) tags['canonical'] = meta.canonicalUrl
  if (meta.ogTitle) tags['og:title'] = meta.ogTitle
  if (meta.ogDescription) tags['og:description'] = meta.ogDescription
  if (meta.ogImage) tags['og:image'] = meta.ogImage
  if (meta.ogType) tags['og:type'] = meta.ogType
  if (meta.twitterCard) tags['twitter:card'] = meta.twitterCard
  if (meta.twitterSite) tags['twitter:site'] = meta.twitterSite
  if (meta.noindex) tags['robots'] = meta.noindex ? (meta.nofollow ? 'noindex, nofollow' : 'noindex') : (meta.nofollow ? 'nofollow' : 'index, follow')

  if (meta.hreflang) {
    for (const h of meta.hreflang) {
      tags[`hreflang:${h.locale}`] = h.url
    }
  }

  return tags
}

export function buildJsonLd(entries: JsonLdEntry[]): string {
  const graphs = entries.map(e => {
    switch (e.type) {
      case 'product': return buildProductJsonLd(e)
      case 'article': return buildArticleJsonLd(e)
      case 'breadcrumb': return buildBreadcrumbJsonLd(e)
      case 'organization': return buildOrganizationJsonLd(e)
      case 'website': return buildWebsiteJsonLd(e)
    }
  })
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graphs })
}

function buildProductJsonLd(p: JsonLdProduct): Record<string, unknown> {
  return {
    '@type': 'Product',
    '@id': `${siteConfig.url}/products/${p.id}`,
    name: p.name,
    description: p.description,
    image: p.image,
    sku: p.sku,
    ...(p.mpn ? { mpn: p.mpn } : {}),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: p.currency,
      availability: `https://schema.org/${p.availability}`,
      url: p.url,
    },
    ...(p.reviewCount && p.ratingValue ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: p.ratingValue,
        reviewCount: p.reviewCount,
      },
    } : {}),
  }
}

function buildArticleJsonLd(a: JsonLdArticle): Record<string, unknown> {
  return {
    '@type': 'Article',
    '@id': `${siteConfig.url}/blog/${a.id}`,
    headline: a.headline,
    description: a.description,
    image: a.image,
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    author: { '@type': 'Person', name: a.author },
    publisher: { '@type': 'Organization', name: a.publisher, ...(a.publisherLogo ? { logo: { '@type': 'ImageObject', url: a.publisherLogo } } : {}) },
    url: a.url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': a.url },
  }
}

function buildBreadcrumbJsonLd(b: JsonLdBreadcrumb): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: b.items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

function buildOrganizationJsonLd(o: JsonLdOrganization): Record<string, unknown> {
  return {
    '@type': 'Organization',
    name: o.name,
    url: o.url,
    ...(o.logo ? { logo: o.logo } : {}),
    ...(o.sameAs ? { sameAs: o.sameAs } : {}),
    ...(o.contactPoint ? { contactPoint: { '@type': 'ContactPoint', ...o.contactPoint } } : {}),
  }
}

function buildWebsiteJsonLd(w: JsonLdWebsite): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    name: w.name,
    url: w.url,
    description: w.description,
    ...(w.searchAction ? {
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${w.searchAction.target}?${w.searchAction.queryParam}={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    } : {}),
  }
}

export function auditPage(url: string, meta: SeoMeta, content: string): SeoAuditResult {
  const checks: SeoCheck[] = []
  const warnings: string[] = []
  const errors: string[] = []

  // Title checks
  if (!meta.title) {
    checks.push({ name: 'meta-title', status: 'fail', message: 'Missing meta title', suggestion: 'Add a title between 30-60 characters' })
    errors.push('meta-title')
  } else if (meta.title.length < 30) {
    checks.push({ name: 'meta-title-length', status: 'warn', message: `Title too short (${meta.title.length} chars)`, suggestion: 'Aim for 50-60 characters' })
    warnings.push('meta-title-length')
  } else if (meta.title.length > 60) {
    checks.push({ name: 'meta-title-length', status: 'warn', message: `Title too long (${meta.title.length} chars)`, suggestion: 'Keep under 60 characters' })
    warnings.push('meta-title-length')
  } else {
    checks.push({ name: 'meta-title', status: 'pass', message: 'Title is optimal' })
  }

  // Description checks
  if (!meta.description) {
    checks.push({ name: 'meta-description', status: 'fail', message: 'Missing meta description', suggestion: 'Add a description between 120-160 characters' })
    errors.push('meta-description')
  } else if (meta.description.length < 120) {
    checks.push({ name: 'meta-description-length', status: 'warn', message: `Description too short (${meta.description.length} chars)`, suggestion: 'Aim for 150-160 characters' })
    warnings.push('meta-description-length')
  } else if (meta.description.length > 160) {
    checks.push({ name: 'meta-description-length', status: 'warn', message: `Description too long (${meta.description.length} chars)`, suggestion: 'Keep under 160 characters' })
    warnings.push('meta-description-length')
  } else {
    checks.push({ name: 'meta-description', status: 'pass', message: 'Description is optimal' })
  }

  // Canonical URL
  if (!meta.canonicalUrl) {
    checks.push({ name: 'canonical-url', status: 'warn', message: 'No canonical URL', suggestion: 'Add a canonical URL to prevent duplicate content issues' })
    warnings.push('canonical-url')
  } else {
    checks.push({ name: 'canonical-url', status: 'pass', message: 'Canonical URL set' })
  }

  // Open Graph
  if (!meta.ogTitle) {
    checks.push({ name: 'og-title', status: 'warn', message: 'Missing og:title', suggestion: 'Add Open Graph title for social sharing' })
    warnings.push('og-title')
  } else {
    checks.push({ name: 'og-title', status: 'pass', message: 'og:title set' })
  }

  if (!meta.ogImage) {
    checks.push({ name: 'og-image', status: 'warn', message: 'Missing og:image', suggestion: 'Add Open Graph image for social sharing previews' })
    warnings.push('og-image')
  } else {
    checks.push({ name: 'og-image', status: 'pass', message: 'og:image set' })
  }

  // Twitter card
  if (!meta.twitterCard) {
    checks.push({ name: 'twitter-card', status: 'warn', message: 'Missing twitter:card', suggestion: 'Add Twitter card for tweet previews' })
    warnings.push('twitter-card')
  } else {
    checks.push({ name: 'twitter-card', status: 'pass', message: 'Twitter card set' })
  }

  // Content checks
  if (!content || content.length < 300) {
    checks.push({ name: 'content-length', status: 'warn', message: `Content too short (${content?.length ?? 0} chars)`, suggestion: 'Aim for at least 300 words of unique content' })
    warnings.push('content-length')
  } else {
    checks.push({ name: 'content-length', status: 'pass', message: 'Content length adequate' })
  }

  // Keyword usage
  if (meta.keywords.length > 0 && content) {
    const usedKeywords = meta.keywords.filter(k => content.toLowerCase().includes(k.toLowerCase()))
    if (usedKeywords.length < meta.keywords.length) {
      checks.push({ name: 'keyword-usage', status: 'warn', message: `${usedKeywords.length}/${meta.keywords.length} keywords found in content`, suggestion: 'Include target keywords naturally in the content' })
      warnings.push('keyword-usage')
    } else {
      checks.push({ name: 'keyword-usage', status: 'pass', message: 'All keywords found in content' })
    }
  }

  // Hreflang
  if (meta.hreflang && meta.hreflang.length > 0) {
    checks.push({ name: 'hreflang', status: 'pass', message: `${meta.hreflang.length} hreflang tags set` })
  }

  const score = Math.max(0, 100 - (errors.length * 15 + warnings.length * 5))
  return { url, score, checks, warnings: warnings.length, errors: errors.length }
}

export function detectRedirectCycle(redirects: Redirect[], source: string, target: string): boolean {
  let current = target
  const visited = new Set([source])
  for (let i = 0; i < 100; i++) {
    if (visited.has(current)) return true
    visited.add(current)
    const next = redirects.find(r => r.active && r.source === current)
    if (!next) return false
    current = next.target
  }
  return true
}

export function buildHreflangTags(url: string, locales: string[]): HreflangTag[] {
  return locales.map(locale => ({
    locale: locale.replace('-', '_'),
    url: `${siteConfig.url}/${locale}${url}`,
  }))
}

interface HreflangTag {
  locale: string
  url: string
}
