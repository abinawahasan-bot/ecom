import type { FaqLocale, FaqStatus } from './faq-types'

export const FAQ_CONFIG = {
  maxQuestionLength: 300,
  maxAnswerLength: 5000,
  maxTagsPerItem: 20,
  maxSearchKeywords: 30,
  maxRelatedItems: 10,
  maxCodeLength: 60,
  maxLabelLength: 120,
  maxDescriptionLength: 600,
  statuses: ['draft', 'published', 'archived'] as FaqStatus[],
  locales: ['en', 'es', 'fr', 'de', 'ja'] as FaqLocale[],
  defaultLocale: 'en' as FaqLocale,
  isValidStatus(s: string): s is FaqStatus {
    return (FAQ_CONFIG.statuses as string[]).includes(s)
  },
  isValidLocale(l: string): l is FaqLocale {
    return (FAQ_CONFIG.locales as string[]).includes(l)
  },
  isValidEmail(e: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  },
  isValidCode(c: string): boolean {
    return /^[a-z0-9_]+$/.test(c)
  },
  defaultCategoryCodes: ['shipping', 'returns', 'account', 'products', 'orders', 'payment'] as const,
}
