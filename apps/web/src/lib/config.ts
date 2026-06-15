export const siteConfig = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.CF_PAGES_URL
      ? process.env.CF_PAGES_URL
      : process.env.NETLIFY_URL
        ? process.env.NETLIFY_URL
        : process.env.RENDER_EXTERNAL_URL
          ? `https://${process.env.RENDER_EXTERNAL_URL}`
          : 'https://www.abinawa-store.com',

  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}/api`
    : 'https://www.abinawa-store.com/api',

  name: process.env.NEXT_PUBLIC_SITE_NAME ?? 'ABINAWA',

  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ??
    'A curated collection of pieces chosen for their craft, longevity, and quiet presence. Made to live with, not just for a season.',

  locale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en-US',
  defaultCurrency: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? 'USD',
  defaultRegion: process.env.NEXT_PUBLIC_DEFAULT_REGION ?? 'US',

  get origin(): string {
    try {
      return new URL(this.url).origin
    } catch {
      return this.url
    }
  },

  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' && !this.url.includes('localhost')
  },

  get isLocalhost(): boolean {
    return this.url.includes('localhost') || this.url.includes('127.0.0.1')
  },
}

export const seoConfig = {
  siteName: siteConfig.name,
  siteUrl: siteConfig.url,
  title: {
    default: `${siteConfig.name} — Considered objects. Enduring design.`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  ogImage: `${siteConfig.url}/og/default.png`,
  twitterHandle: '@abinawa',
}
