import type { StaticPageStatus, StaticPageTemplate } from './pages-types'

export const PAGES_CONFIG = {
  maxTitleLength: 200,
  maxSlugLength: 120,
  maxExcerptLength: 600,
  maxContentLength: 100000,
  maxSeoTitleLength: 70,
  maxSeoDescriptionLength: 200,
  maxSeoKeywords: 20,
  maxSearchKeywords: 30,
  maxRelatedPages: 10,
  maxSectionsPerPage: 50,
  maxSectionBodyLength: 20000,
  maxSectionsTitleLength: 200,
  maxAuthorEmailLength: 200,
  statuses: ['draft', 'published', 'archived'] as StaticPageStatus[],
  templates: [
    'about', 'contact', 'terms', 'privacy', 'cookies', 'accessibility',
    'shipping', 'returns', 'payment', 'warranty', 'careers', 'press',
    'stores', 'sustainability', 'loyalty', 'gift_cards', 'size_guide', 'custom',
  ] as StaticPageTemplate[],
  sectionTypes: [
    'header', 'hero', 'body', 'rich_text', 'image', 'video',
    'cta', 'form', 'faq', 'testimonial', 'stats', 'team',
    'locations', 'press_release', 'gallery',
  ] as const,
  isValidStatus(s: string): s is StaticPageStatus { return (PAGES_CONFIG.statuses as string[]).includes(s) },
  isValidTemplate(t: string): t is StaticPageTemplate { return (PAGES_CONFIG.templates as string[]).includes(t) },
  isValidEmail(e: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) },
  isValidSlug(s: string): boolean { return /^[a-z0-9-]+$/.test(s) },
  isValidLocale(l: string): boolean { return /^[a-z]{2}$/.test(l) },
}
