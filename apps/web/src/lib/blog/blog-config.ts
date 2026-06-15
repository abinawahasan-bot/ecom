import type { BlogCategory, BlogStatus } from './blog-types'

export const BLOG_CONFIG = {
  defaultReadingTimePerWords: 200,
  maxTitleLength: 200,
  maxExcerptLength: 500,
  maxBodyLength: 50000,
  maxTagsPerPost: 12,
  maxRelatedSkusPerPost: 20,
  maxAuthorNameLength: 120,
  maxCommentBodyLength: 4000,
  maxNameLength: 120,
  maxCommentAuthorNameLength: 120,
  defaultMaxRelated: 6,
  publishableStatuses: ['published'] as BlogStatus[],
  visibleStatuses: ['published'] as BlogStatus[],
  isValidCategory(c: string): c is BlogCategory {
    return ['style_guide', 'sustainability', 'product_spotlight', 'behind_the_scenes', 'lookbook', 'news', 'interview'].includes(c)
  },
  isValidStatus(s: string): s is BlogStatus {
    return ['draft', 'scheduled', 'published', 'archived'].includes(s)
  },
  enforceUniqueSlugs: true,
  enforceUniqueCategoryCodes: true,
}

void {} as Record<string, never>
