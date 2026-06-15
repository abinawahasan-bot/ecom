export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD'

export type BlogStatus = 'draft' | 'scheduled' | 'published' | 'archived'
export type BlogCategory = 'style_guide' | 'sustainability' | 'product_spotlight' | 'behind_the_scenes' | 'lookbook' | 'news' | 'interview'
export type BlogCommentStatus = 'pending' | 'approved' | 'rejected' | 'spam'

export interface BlogCategoryRecord {
  id: string
  code: string
  name: string
  description: string
  slug: string
  heroImageUrl?: string
  postCount: number
  active: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string
}

export interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  status: BlogStatus
  categoryCode: BlogCategory
  authorName: string
  authorRole?: string
  authorAvatarUrl?: string
  tags: string[]
  heroImageUrl?: string
  heroImageAlt?: string
  publishedAt?: string
  scheduledFor?: string
  readingTimeMinutes: number
  viewCount: number
  commentCount: number
  relatedSkus: string[]
  seoTitle?: string
  seoDescription?: string
  featured: boolean
  pinnedToTop: boolean
  createdAt: string
  updatedAt: string
}

export interface BlogComment {
  id: string
  commentNumber: string
  postId: string
  authorName: string
  authorEmail?: string
  body: string
  status: BlogCommentStatus
  parentCommentId?: string
  moderatedBy?: string
  moderatedAt?: string
  helpfulCount: number
  reportedCount: number
  createdAt: string
  updatedAt: string
}

export interface BlogAuditEntry {
  id: string
  type: string
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export interface BlogStore {
  categories: Map<string, BlogCategoryRecord>
  posts: Map<string, BlogPost>
  comments: Map<string, BlogComment>
  categorySequence: number
  postSequence: number
  commentSequence: number
  auditLog: BlogAuditEntry[]
}

export interface CreateBlogCategoryInput {
  code: BlogCategory
  name: string
  description: string
  slug: string
  heroImageUrl?: string
  displayOrder?: number
  active?: boolean
}

export interface UpdateBlogCategoryInput {
  name?: string
  description?: string
  slug?: string
  heroImageUrl?: string
  displayOrder?: number
  active?: boolean
}

export interface CreateBlogPostInput {
  slug: string
  title: string
  excerpt: string
  body: string
  status?: BlogStatus
  categoryCode: BlogCategory
  authorName: string
  authorRole?: string
  authorAvatarUrl?: string
  tags?: string[]
  heroImageUrl?: string
  heroImageAlt?: string
  scheduledFor?: string
  readingTimeMinutes?: number
  relatedSkus?: string[]
  seoTitle?: string
  seoDescription?: string
  featured?: boolean
  pinnedToTop?: boolean
}

export interface UpdateBlogPostInput {
  title?: string
  excerpt?: string
  body?: string
  status?: BlogStatus
  categoryCode?: BlogCategory
  authorName?: string
  authorRole?: string
  authorAvatarUrl?: string
  tags?: string[]
  heroImageUrl?: string
  heroImageAlt?: string
  scheduledFor?: string
  readingTimeMinutes?: number
  relatedSkus?: string[]
  seoTitle?: string
  seoDescription?: string
  featured?: boolean
  pinnedToTop?: boolean
}

export interface CreateBlogCommentInput {
  postId: string
  authorName: string
  authorEmail?: string
  body: string
  parentCommentId?: string
}

export interface UpdateBlogCommentInput {
  body?: string
  status?: BlogCommentStatus
  moderatedBy?: string
}
