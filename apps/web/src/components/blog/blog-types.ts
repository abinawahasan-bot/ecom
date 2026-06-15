import type { BlogCategory, BlogCategoryRecord, BlogComment, BlogCommentStatus, BlogPost, BlogStatus } from '@/lib/blog'

export type {
  BlogCategory,
  BlogCategoryRecord,
  BlogComment,
  BlogCommentStatus,
  BlogPost,
  BlogStatus,
}

export interface BlogPostView {
  id: string
  slug: string
  title: string
  excerpt: string
  status: BlogStatus
  categoryCode: BlogCategory
  categoryName: string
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
  featured: boolean
  pinnedToTop: boolean
  createdAt: string
  updatedAt: string
  isPublished: boolean
  isScheduled: boolean
  tone: 'success' | 'info' | 'warning' | 'neutral'
  statusLabel: string
  categoryLabel: string
}

export interface BlogCategoryView {
  id: string
  code: BlogCategory
  name: string
  description: string
  slug: string
  heroImageUrl?: string
  postCount: number
  active: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string
  tone: 'success' | 'neutral'
  statusLabel: string
}

export interface BlogCommentView {
  id: string
  commentNumber: string
  postId: string
  postTitle: string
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
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  statusLabel: string
}

export type BlogTabKey = 'posts' | 'categories' | 'comments' | 'analytics'

export interface BlogTabDescriptor {
  key: BlogTabKey
  label: string
  description: string
  badge: number
}

export interface BlogAnalyticsView {
  totalPosts: number
  publishedPosts: number
  scheduledPosts: number
  draftPosts: number
  archivedPosts: number
  totalCategories: number
  totalComments: number
  approvedComments: number
  pendingComments: number
  spamComments: number
  totalViews: number
  totalReadingMinutes: number
  mostViewedPost: BlogPostView | null
  mostCommentedPost: BlogPostView | null
  postsByCategory: { code: BlogCategory; label: string; count: number }[]
  tone: 'success' | 'info' | 'warning' | 'neutral'
  summary: string
}
