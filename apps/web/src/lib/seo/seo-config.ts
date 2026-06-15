export const SEO_CONFIG = {
  maxTitleLength: 60,
  maxDescriptionLength: 160,
  maxKeywords: 10,
  defaultLocale: 'en-US',
  supportedLocales: ['en-US', 'en-GB', 'id-ID', 'ja-JP', 'zh-CN', 'de-DE', 'fr-FR', 'es-ES'],
  siteName: 'MERIDIAN',
  twitterSite: '@meridian',
  ogImageDefault: '/og-default.png',
  audit: {
    maxUrlsPerBatch: 50,
    defaultScores: { meta: 30, structured: 25, performance: 20, links: 15, social: 10 },
  },
} as const
