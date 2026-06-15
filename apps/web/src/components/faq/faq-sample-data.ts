import { buildFaqCategorySeed, buildFaqItemSeed } from './faq-test-fixtures'
import type { FaqCategory, FaqItem } from '@/lib/faq'

export interface FaqSeed {
  categories: FaqCategory[]
  items: FaqItem[]
}

export function buildFaqSeed(): FaqSeed {
  const categories = buildFaqCategorySeed()
  const items = buildFaqItemSeed().map((e) => e.item)
  const counts = new Map<string, number>()
  for (const i of items) counts.set(i.categoryId, (counts.get(i.categoryId) ?? 0) + 1)
  for (const c of categories) c.itemCount = counts.get(c.id) ?? 0
  return { categories, items }
}

export const faqSampleSeed: FaqSeed = buildFaqSeed()
