import type { MetadataRoute } from 'next'
import { SEO_CONFIG } from '@/lib/seo/seo-config'
import { siteConfig } from '@/lib/config'

async function fetchProducts(): Promise<Array<{ slug: string; updatedAt: string }>> {
  try {
    const baseUrl = process.env['API_BASE_URL'] ?? siteConfig.url
    const res = await fetch(`${baseUrl}/api/v1/products?limit=1000`, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const json = await res.json()
    return json.data?.items ?? []
  } catch {
    return []
  }
}

async function fetchBlogArticles(): Promise<Array<{ slug: string; publishedAt: string }>> {
  try {
    const baseUrl = process.env['API_BASE_URL'] ?? siteConfig.url
    const res = await fetch(`${baseUrl}/api/v1/content/blog`, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const json = await res.json()
    return json.data?.items ?? []
  } catch {
    return []
  }
}

async function fetchCategories(): Promise<Array<{ slug: string }>> {
  try {
    const baseUrl = process.env['API_BASE_URL'] ?? siteConfig.url
    const res = await fetch(`${baseUrl}/api/v1/products/categories/list`, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const json = await res.json()
    return json.data ?? []
  } catch {
    return []
  }
}

async function fetchPages(): Promise<Array<{ slug: string; updatedAt: string }>> {
  try {
    const baseUrl = process.env['API_BASE_URL'] ?? siteConfig.url
    const res = await fetch(`${baseUrl}/api/v1/content/pages?status=published`, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const json = await res.json()
    return json.data ?? []
  } catch {
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticRoutes = [
    { url: `${siteConfig.url}`, lastModified: now, changeFrequency: 'daily' as const, priority: 1 },
    { url: `${siteConfig.url}/shop`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.9 },
    { url: `${siteConfig.url}/cart`, lastModified: now, changeFrequency: 'never' as const, priority: 0.3 },
    { url: `${siteConfig.url}/about`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${siteConfig.url}/sustainability`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${siteConfig.url}/shipping`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${siteConfig.url}/returns`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${siteConfig.url}/contact`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${siteConfig.url}/privacy`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${siteConfig.url}/terms`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${siteConfig.url}/accessibility`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.3 },
  ]

  // Dynamic routes from API
  const [products, articles, categories, pages] = await Promise.all([
    fetchProducts(),
    fetchBlogArticles(),
    fetchCategories(),
    fetchPages(),
  ])

  const productRoutes = products.map((p) => ({
    url: `${siteConfig.url}/products/${p.slug}`,
    lastModified: new Date(p.updatedAt ?? now),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const categoryRoutes = categories.map((c) => ({
    url: `${siteConfig.url}/shop/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  const blogRoutes = articles.map((a) => ({
    url: `${siteConfig.url}/blog/${a.slug}`,
    lastModified: new Date(a.publishedAt ?? now),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  const pageRoutes = pages.map((p) => ({
    url: `${siteConfig.url}/${p.slug}`,
    lastModified: new Date(p.updatedAt ?? now),
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }))

  // Add hreflang alternate URLs for supported locales
  const localizedRoutes = SEO_CONFIG.supportedLocales
    .filter(l => l !== SEO_CONFIG.defaultLocale)
    .flatMap(locale => staticRoutes.map(r => ({
      url: `${siteConfig.url}/${locale}${r.url.replace(siteConfig.url, '')}`,
      lastModified: r.lastModified,
      changeFrequency: r.changeFrequency,
      priority: 0.4,
    })))

  return [
    ...staticRoutes,
    ...productRoutes,
    ...categoryRoutes,
    ...blogRoutes,
    ...pageRoutes,
    ...localizedRoutes,
  ]
}
