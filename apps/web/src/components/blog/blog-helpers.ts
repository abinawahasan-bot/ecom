import { formatCategory, formatCommentStatus, formatDate, formatDateTime, formatStatus, statusTone, commentStatusTone, isPublishedAt } from '@/lib/blog'
import type { BlogCategory, BlogCategoryRecord, BlogComment, BlogCommentStatus, BlogPost, BlogStatus } from '@/lib/blog'
import type { BlogAnalyticsView, BlogCategoryView, BlogCommentView, BlogPostView } from './blog-types'

export function toBlogCategoryView(c: BlogCategoryRecord): BlogCategoryView {
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    description: c.description,
    slug: c.slug,
    ...(c.heroImageUrl !== undefined ? { heroImageUrl: c.heroImageUrl } : {}),
    postCount: c.postCount,
    active: c.active,
    displayOrder: c.displayOrder,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    tone: c.active ? 'success' : 'neutral',
    statusLabel: c.active ? 'Active' : 'Inactive',
  }
}

export function toBlogPostView(p: BlogPost, categoryNameLookup: (code: string) => string): BlogPostView {
  const tone = statusTone(p.status)
  const at = new Date().toISOString()
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    status: p.status,
    categoryCode: p.categoryCode,
    categoryName: categoryNameLookup(p.categoryCode),
    authorName: p.authorName,
    ...(p.authorRole !== undefined ? { authorRole: p.authorRole } : {}),
    ...(p.authorAvatarUrl !== undefined ? { authorAvatarUrl: p.authorAvatarUrl } : {}),
    tags: p.tags,
    ...(p.heroImageUrl !== undefined ? { heroImageUrl: p.heroImageUrl } : {}),
    ...(p.heroImageAlt !== undefined ? { heroImageAlt: p.heroImageAlt } : {}),
    ...(p.publishedAt !== undefined ? { publishedAt: p.publishedAt } : {}),
    ...(p.scheduledFor !== undefined ? { scheduledFor: p.scheduledFor } : {}),
    readingTimeMinutes: p.readingTimeMinutes,
    viewCount: p.viewCount,
    commentCount: p.commentCount,
    relatedSkus: p.relatedSkus,
    featured: p.featured,
    pinnedToTop: p.pinnedToTop,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    isPublished: p.status === 'published' && isPublishedAt(p.publishedAt, at),
    isScheduled: p.status === 'scheduled',
    tone,
    statusLabel: formatStatus(p.status),
    categoryLabel: formatCategory(p.categoryCode as BlogCategory),
  }
}

export function toBlogCommentView(c: BlogComment, postTitleLookup: (id: string) => string): BlogCommentView {
  return {
    id: c.id,
    commentNumber: c.commentNumber,
    postId: c.postId,
    postTitle: postTitleLookup(c.postId),
    authorName: c.authorName,
    ...(c.authorEmail !== undefined ? { authorEmail: c.authorEmail } : {}),
    body: c.body,
    status: c.status,
    ...(c.parentCommentId !== undefined ? { parentCommentId: c.parentCommentId } : {}),
    ...(c.moderatedBy !== undefined ? { moderatedBy: c.moderatedBy } : {}),
    ...(c.moderatedAt !== undefined ? { moderatedAt: c.moderatedAt } : {}),
    helpfulCount: c.helpfulCount,
    reportedCount: c.reportedCount,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    tone: commentStatusTone(c.status),
    statusLabel: formatCommentStatus(c.status),
  }
}

export function buildBlogAnalytics(
  posts: BlogPostView[],
  categories: BlogCategoryView[],
  comments: BlogCommentView[],
): BlogAnalyticsView {
  const totalPosts = posts.length
  const publishedPosts = posts.filter((p) => p.status === 'published').length
  const scheduledPosts = posts.filter((p) => p.status === 'scheduled').length
  const draftPosts = posts.filter((p) => p.status === 'draft').length
  const archivedPosts = posts.filter((p) => p.status === 'archived').length
  const totalCategories = categories.length
  const totalComments = comments.length
  const approvedComments = comments.filter((c) => c.status === 'approved').length
  const pendingComments = comments.filter((c) => c.status === 'pending').length
  const spamComments = comments.filter((c) => c.status === 'spam').length
  const totalViews = posts.reduce((sum, p) => sum + p.viewCount, 0)
  const totalReadingMinutes = posts.reduce((sum, p) => sum + p.readingTimeMinutes, 0)
  const mostViewedPost = posts.length === 0 ? null : posts.slice().sort((a, b) => b.viewCount - a.viewCount)[0] ?? null
  const mostCommentedPost = posts.length === 0 ? null : posts.slice().sort((a, b) => b.commentCount - a.commentCount)[0] ?? null
  const categoryCodes: BlogCategory[] = ['style_guide', 'sustainability', 'product_spotlight', 'behind_the_scenes', 'lookbook', 'news', 'interview']
  const postsByCategory = categoryCodes.map((code) => {
    const label = formatCategory(code)
    const count = posts.filter((p) => p.categoryCode === code).length
    return { code, label, count }
  })
  const tone: 'success' | 'info' | 'warning' | 'neutral' = pendingComments === 0 ? 'success' : pendingComments > 5 ? 'warning' : 'info'
  const summary = `${totalPosts} posts · ${publishedPosts} live · ${pendingComments} comments pending · ${totalViews.toLocaleString('en-US')} views`
  return { totalPosts, publishedPosts, scheduledPosts, draftPosts, archivedPosts, totalCategories, totalComments, approvedComments, pendingComments, spamComments, totalViews, totalReadingMinutes, mostViewedPost, mostCommentedPost, postsByCategory, tone, summary }
}

export function filterBlogPostsByStatus(posts: BlogPostView[], status: BlogStatus | 'all'): BlogPostView[] {
  if (status === 'all') return posts
  return posts.filter((p) => p.status === status)
}

export function filterBlogPostsByCategory(posts: BlogPostView[], category: BlogCategory | 'all'): BlogPostView[] {
  if (category === 'all') return posts
  return posts.filter((p) => p.categoryCode === category)
}

export function filterBlogCommentsByStatus(comments: BlogCommentView[], status: BlogCommentStatus | 'all'): BlogCommentView[] {
  if (status === 'all') return comments
  return comments.filter((c) => c.status === status)
}

export function blogPostStatusOptions(): { value: BlogStatus; label: string }[] {
  return [
    { value: 'draft', label: 'Draft' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' },
  ]
}

export function blogCategoryOptions(): { value: BlogCategory; label: string }[] {
  return [
    { value: 'style_guide', label: 'Style Guide' },
    { value: 'sustainability', label: 'Sustainability' },
    { value: 'product_spotlight', label: 'Product Spotlight' },
    { value: 'behind_the_scenes', label: 'Behind the Scenes' },
    { value: 'lookbook', label: 'Lookbook' },
    { value: 'news', label: 'News' },
    { value: 'interview', label: 'Interview' },
  ]
}

export function blogCommentStatusOptions(): { value: BlogCommentStatus; label: string }[] {
  return [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'spam', label: 'Spam' },
  ]
}

export function formatBlogDate(iso: string | undefined): string {
  return formatDate(iso)
}

export function formatBlogDateTime(iso: string | undefined): string {
  return formatDateTime(iso)
}

export function sortBlogPostsByRecency(posts: BlogPostView[]): BlogPostView[] {
  return posts.slice().sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt))
}
