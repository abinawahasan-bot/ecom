export type FaqStatus = 'draft' | 'published' | 'archived'
export type FaqLocale = 'en' | 'es' | 'fr' | 'de' | 'ja'

export interface FaqCategory {
  id: string
  code: string
  label: string
  description: string
  parentId?: string
  order: number
  isActive: boolean
  itemCount: number
  createdAt: string
  updatedAt: string
}

export interface FaqItem {
  id: string
  questionNumber: string
  question: string
  answer: string
  categoryId: string
  tags: string[]
  status: FaqStatus
  locales: FaqLocale[]
  authorEmail: string
  viewCount: number
  helpfulCount: number
  notHelpfulCount: number
  relatedItemIds: string[]
  searchKeywords: string[]
  createdAt: string
  updatedAt: string
  publishedAt?: string
  archivedAt?: string
}

export interface FaqSearchLogEntry {
  id: string
  term: string
  matchedItemId?: string
  resultCount: number
  occurredAt: string
}

export interface FaqStore {
  items: Map<string, FaqItem>
  categories: Map<string, FaqCategory>
  sequence: number
  categorySequence: number
  searchLog: FaqSearchLogEntry[]
  auditLog: { id: string; type: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }[]
}

export interface CreateFaqItemInput {
  question: string
  answer: string
  categoryId: string
  tags?: string[]
  locales?: FaqLocale[]
  authorEmail: string
  searchKeywords?: string[]
  relatedItemIds?: string[]
  status?: FaqStatus
}

export interface UpdateFaqItemInput {
  question?: string
  answer?: string
  categoryId?: string
  tags?: string[]
  locales?: FaqLocale[]
  searchKeywords?: string[]
  relatedItemIds?: string[]
  status?: FaqStatus
}

export interface CreateFaqCategoryInput {
  code: string
  label: string
  description: string
  parentId?: string
  order?: number
  isActive?: boolean
}

export interface UpdateFaqCategoryInput {
  code?: string
  label?: string
  description?: string
  parentId?: string
  order?: number
  isActive?: boolean
}
