import { BLOG_CONFIG } from './blog-config'
import { ConflictError, DuplicateError, InvalidStateTransitionError, NotFoundError, ValidationError } from './blog-errors'
import { estimateReadingMinutes, isValidCategory, isValidCommentStatus, isValidEmail, isValidSlug, isValidStatus, nowIso } from './blog-helpers'
import { appendBlogEvent, getCategoryByCode, getCategoryById, getCategoryBySlug, getPostById, getPostBySlug, listCommentsByPost, listPostsByCategory, listPostsByTag, nextCategorySequence, nextCommentSequence, nextPostSequence } from './blog-store'
import type {
  BlogCategoryRecord,
  BlogComment,
  BlogCommentStatus,
  BlogPost,
  BlogStatus,
  BlogStore,
  CreateBlogCategoryInput,
  CreateBlogCommentInput,
  CreateBlogPostInput,
  UpdateBlogCategoryInput,
  UpdateBlogCommentInput,
  UpdateBlogPostInput,
} from './blog-types'

export function createCategory(store: BlogStore, input: CreateBlogCategoryInput): BlogCategoryRecord {
  if (!isValidCategory(input.code)) throw new ValidationError(`Invalid category code: ${input.code}`, 'code')
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Category name is required', 'name')
  if (input.name.length > BLOG_CONFIG.maxNameLength) throw new ValidationError(`Name too long (max ${BLOG_CONFIG.maxNameLength})`, 'name')
  if (!input.slug || !isValidSlug(input.slug)) throw new ValidationError('Slug must be kebab-case', 'slug')
  if (!isValidSlug(input.slug)) throw new ValidationError('Slug must be kebab-case', 'slug')
  if (getCategoryByCode(store, input.code)) throw new DuplicateError('Category', 'code')
  if (getCategoryBySlug(store, input.slug)) throw new DuplicateError('Category', 'slug')

  const now = nowIso()
  nextCategorySequence(store)
  const category: BlogCategoryRecord = {
    id: `cat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    code: input.code,
    name: input.name.trim(),
    description: input.description,
    slug: input.slug,
    postCount: 0,
    active: input.active ?? true,
    displayOrder: input.displayOrder ?? 100,
    createdAt: now,
    updatedAt: now,
    ...(input.heroImageUrl !== undefined ? { heroImageUrl: input.heroImageUrl } : {}),
  }
  store.categories.set(category.id, category)
  appendBlogEvent(store, 'category.created', { id: category.id, code: category.code, slug: category.slug })
  return category
}

export function updateCategory(store: BlogStore, id: string, input: UpdateBlogCategoryInput): BlogCategoryRecord {
  const existing = getCategoryById(store, id)
  if (!existing) throw new NotFoundError('Category', id)
  if (input.name !== undefined && input.name.trim().length === 0) throw new ValidationError('Name cannot be empty', 'name')
  if (input.name !== undefined && input.name.length > BLOG_CONFIG.maxNameLength) throw new ValidationError(`Name too long (max ${BLOG_CONFIG.maxNameLength})`, 'name')
  if (input.slug !== undefined && !isValidSlug(input.slug)) throw new ValidationError('Slug must be kebab-case', 'slug')
  if (input.slug !== undefined && input.slug !== existing.slug) {
    const collision = getCategoryBySlug(store, input.slug)
    if (collision && collision.id !== id) throw new DuplicateError('Category', 'slug')
  }

  const updated: BlogCategoryRecord = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.slug !== undefined ? { slug: input.slug } : {}),
    ...(input.heroImageUrl !== undefined ? { heroImageUrl: input.heroImageUrl } : {}),
    ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    updatedAt: nowIso(),
  }
  store.categories.set(id, updated)
  appendBlogEvent(store, 'category.updated', { id, name: updated.name, active: updated.active })
  return updated
}

export function deleteCategory(store: BlogStore, id: string): void {
  const existing = getCategoryById(store, id)
  if (!existing) throw new NotFoundError('Category', id)
  const posts = listPostsByCategory(store, existing.code)
  if (posts.length > 0) throw new ConflictError(`Cannot delete category with ${posts.length} post(s)`, 'id')
  store.categories.delete(id)
  appendBlogEvent(store, 'category.deleted', { id, code: existing.code })
}

export function createPost(store: BlogStore, input: CreateBlogPostInput): BlogPost {
  if (!isValidCategory(input.categoryCode)) throw new ValidationError(`Invalid category: ${input.categoryCode}`, 'categoryCode')
  if (!isValidSlug(input.slug)) throw new ValidationError('Slug must be kebab-case', 'slug')
  if (!input.title || input.title.trim().length === 0) throw new ValidationError('Title is required', 'title')
  if (input.title.length > BLOG_CONFIG.maxTitleLength) throw new ValidationError(`Title too long (max ${BLOG_CONFIG.maxTitleLength})`, 'title')
  if (!input.excerpt || input.excerpt.length === 0) throw new ValidationError('Excerpt is required', 'excerpt')
  if (input.excerpt.length > BLOG_CONFIG.maxExcerptLength) throw new ValidationError(`Excerpt too long (max ${BLOG_CONFIG.maxExcerptLength})`, 'excerpt')
  if (!input.body) throw new ValidationError('Body is required', 'body')
  if (input.body.length > BLOG_CONFIG.maxBodyLength) throw new ValidationError(`Body too long (max ${BLOG_CONFIG.maxBodyLength})`, 'body')
  if (!input.authorName || input.authorName.trim().length === 0) throw new ValidationError('Author name is required', 'authorName')
  if (input.authorName.length > BLOG_CONFIG.maxAuthorNameLength) throw new ValidationError(`Author name too long (max ${BLOG_CONFIG.maxAuthorNameLength})`, 'authorName')
  if (getPostBySlug(store, input.slug)) throw new DuplicateError('Post', 'slug')
  if (!getCategoryByCode(store, input.categoryCode)) throw new NotFoundError('Category', input.categoryCode)

  const status: BlogStatus = input.status ?? 'draft'
  if (!isValidStatus(status)) throw new ValidationError(`Invalid status: ${status}`, 'status')
  const tags = input.tags ?? []
  if (tags.length > BLOG_CONFIG.maxTagsPerPost) throw new ValidationError(`Too many tags (max ${BLOG_CONFIG.maxTagsPerPost})`, 'tags')
  const relatedSkus = input.relatedSkus ?? []
  if (relatedSkus.length > BLOG_CONFIG.maxRelatedSkusPerPost) throw new ValidationError(`Too many related SKUs (max ${BLOG_CONFIG.maxRelatedSkusPerPost})`, 'relatedSkus')

  const now = nowIso()
  const reading = input.readingTimeMinutes ?? estimateReadingMinutes(input.body)
  nextPostSequence(store)
  const post: BlogPost = {
    id: `post_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    slug: input.slug,
    title: input.title.trim(),
    excerpt: input.excerpt,
    body: input.body,
    status,
    categoryCode: input.categoryCode,
    authorName: input.authorName.trim(),
    tags,
    readingTimeMinutes: reading,
    viewCount: 0,
    commentCount: 0,
    relatedSkus,
    featured: input.featured ?? false,
    pinnedToTop: input.pinnedToTop ?? false,
    createdAt: now,
    updatedAt: now,
    ...(input.authorRole !== undefined ? { authorRole: input.authorRole } : {}),
    ...(input.authorAvatarUrl !== undefined ? { authorAvatarUrl: input.authorAvatarUrl } : {}),
    ...(input.heroImageUrl !== undefined ? { heroImageUrl: input.heroImageUrl } : {}),
    ...(input.heroImageAlt !== undefined ? { heroImageAlt: input.heroImageAlt } : {}),
    ...(status === 'scheduled' && input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}),
    ...(status === 'published' ? { publishedAt: now } : {}),
    ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
    ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
  }
  store.posts.set(post.id, post)
  incrementCategoryPostCount(store, post.categoryCode, 1)
  appendBlogEvent(store, 'post.created', { id: post.id, slug: post.slug, status: post.status, category: post.categoryCode })
  return post
}

export function updatePost(store: BlogStore, id: string, input: UpdateBlogPostInput): BlogPost {
  const existing = getPostById(store, id)
  if (!existing) throw new NotFoundError('Post', id)
  if (input.title !== undefined && input.title.trim().length === 0) throw new ValidationError('Title cannot be empty', 'title')
  if (input.title !== undefined && input.title.length > BLOG_CONFIG.maxTitleLength) throw new ValidationError(`Title too long (max ${BLOG_CONFIG.maxTitleLength})`, 'title')
  if (input.excerpt !== undefined && input.excerpt.length === 0) throw new ValidationError('Excerpt cannot be empty', 'excerpt')
  if (input.excerpt !== undefined && input.excerpt.length > BLOG_CONFIG.maxExcerptLength) throw new ValidationError(`Excerpt too long (max ${BLOG_CONFIG.maxExcerptLength})`, 'excerpt')
  if (input.body !== undefined && input.body.length > BLOG_CONFIG.maxBodyLength) throw new ValidationError(`Body too long (max ${BLOG_CONFIG.maxBodyLength})`, 'body')
  if (input.authorName !== undefined && input.authorName.length > BLOG_CONFIG.maxAuthorNameLength) throw new ValidationError(`Author name too long (max ${BLOG_CONFIG.maxAuthorNameLength})`, 'authorName')
  if (input.categoryCode !== undefined && !isValidCategory(input.categoryCode)) throw new ValidationError(`Invalid category: ${input.categoryCode}`, 'categoryCode')
  if (input.categoryCode !== undefined && !getCategoryByCode(store, input.categoryCode)) throw new NotFoundError('Category', input.categoryCode)
  if (input.tags !== undefined && input.tags.length > BLOG_CONFIG.maxTagsPerPost) throw new ValidationError(`Too many tags (max ${BLOG_CONFIG.maxTagsPerPost})`, 'tags')
  if (input.relatedSkus !== undefined && input.relatedSkus.length > BLOG_CONFIG.maxRelatedSkusPerPost) throw new ValidationError(`Too many related SKUs (max ${BLOG_CONFIG.maxRelatedSkusPerPost})`, 'relatedSkus')

  const newStatus: BlogStatus = input.status ?? existing.status
  if (input.status !== undefined && input.status !== existing.status) {
    validateStatusTransition(existing.status, newStatus)
  }

  const newCategory = input.categoryCode ?? existing.categoryCode
  const updated: BlogPost = {
    ...existing,
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
    ...(input.body !== undefined ? { body: input.body, readingTimeMinutes: input.readingTimeMinutes ?? estimateReadingMinutes(input.body) } : {}),
    ...(input.status !== undefined ? { status: newStatus } : {}),
    ...(input.categoryCode !== undefined ? { categoryCode: newCategory } : {}),
    ...(input.authorName !== undefined ? { authorName: input.authorName.trim() } : {}),
    ...(input.authorRole !== undefined ? { authorRole: input.authorRole } : {}),
    ...(input.authorAvatarUrl !== undefined ? { authorAvatarUrl: input.authorAvatarUrl } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.heroImageUrl !== undefined ? { heroImageUrl: input.heroImageUrl } : {}),
    ...(input.heroImageAlt !== undefined ? { heroImageAlt: input.heroImageAlt } : {}),
    ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
    ...(input.readingTimeMinutes !== undefined ? { readingTimeMinutes: input.readingTimeMinutes } : {}),
    ...(input.relatedSkus !== undefined ? { relatedSkus: input.relatedSkus } : {}),
    ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
    ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
    ...(input.featured !== undefined ? { featured: input.featured } : {}),
    ...(input.pinnedToTop !== undefined ? { pinnedToTop: input.pinnedToTop } : {}),
    updatedAt: nowIso(),
  }
  if (input.status === 'published' && existing.status !== 'published') {
    updated.publishedAt = nowIso()
    updated.scheduledFor = undefined
  }
  if (input.status === 'scheduled' && input.scheduledFor) {
    updated.scheduledFor = input.scheduledFor
    updated.publishedAt = undefined
  }
  store.posts.set(id, updated)
  if (input.categoryCode !== undefined && input.categoryCode !== existing.categoryCode) {
    incrementCategoryPostCount(store, existing.categoryCode, -1)
    incrementCategoryPostCount(store, input.categoryCode, 1)
  }
  appendBlogEvent(store, 'post.updated', { id, status: updated.status, category: updated.categoryCode })
  return updated
}

export function deletePost(store: BlogStore, id: string): void {
  const existing = getPostById(store, id)
  if (!existing) throw new NotFoundError('Post', id)
  store.posts.delete(id)
  incrementCategoryPostCount(store, existing.categoryCode, -1)
  for (const c of Array.from(store.comments.values())) {
    if (c.postId === id) store.comments.delete(c.id)
  }
  appendBlogEvent(store, 'post.deleted', { id, slug: existing.slug })
}

export function incrementPostViewCount(store: BlogStore, id: string): BlogPost {
  const post = getPostById(store, id)
  if (!post) throw new NotFoundError('Post', id)
  const updated: BlogPost = { ...post, viewCount: post.viewCount + 1, updatedAt: nowIso() }
  store.posts.set(id, updated)
  return updated
}

export function publishPost(store: BlogStore, id: string): BlogPost {
  const post = getPostById(store, id)
  if (!post) throw new NotFoundError('Post', id)
  validateStatusTransition(post.status, 'published')
  return updatePost(store, id, { status: 'published' })
}

export function archivePost(store: BlogStore, id: string): BlogPost {
  const post = getPostById(store, id)
  if (!post) throw new NotFoundError('Post', id)
  return updatePost(store, id, { status: 'archived' })
}

export function schedulePost(store: BlogStore, id: string, scheduledFor: string): BlogPost {
  const post = getPostById(store, id)
  if (!post) throw new NotFoundError('Post', id)
  if (new Date(scheduledFor).getTime() <= Date.now()) throw new ValidationError('Scheduled time must be in the future', 'scheduledFor')
  validateStatusTransition(post.status, 'scheduled')
  return updatePost(store, id, { status: 'scheduled', scheduledFor })
}

function validateStatusTransition(from: BlogStatus, to: BlogStatus): void {
  const allowed: Record<BlogStatus, BlogStatus[]> = {
    draft: ['scheduled', 'published', 'archived'],
    scheduled: ['draft', 'published', 'archived'],
    published: ['archived', 'draft'],
    archived: ['draft'],
  }
  if (!allowed[from].includes(to)) throw new InvalidStateTransitionError(from, to)
}

function incrementCategoryPostCount(store: BlogStore, code: string, delta: number): void {
  for (const c of store.categories.values()) {
    if (c.code === code) {
      const updated: BlogCategoryRecord = { ...c, postCount: Math.max(0, c.postCount + delta), updatedAt: nowIso() }
      store.categories.set(c.id, updated)
      return
    }
  }
}

export function createComment(store: BlogStore, input: CreateBlogCommentInput): BlogComment {
  if (!getPostById(store, input.postId)) throw new NotFoundError('Post', input.postId)
  if (!input.authorName || input.authorName.trim().length === 0) throw new ValidationError('Author name is required', 'authorName')
  if (input.authorName.length > BLOG_CONFIG.maxCommentAuthorNameLength) throw new ValidationError(`Author name too long (max ${BLOG_CONFIG.maxCommentAuthorNameLength})`, 'authorName')
  if (!input.body || input.body.trim().length === 0) throw new ValidationError('Comment body is required', 'body')
  if (input.body.length > BLOG_CONFIG.maxCommentBodyLength) throw new ValidationError(`Comment too long (max ${BLOG_CONFIG.maxCommentBodyLength})`, 'body')
  if (input.authorEmail !== undefined && input.authorEmail.length > 0 && !isValidEmail(input.authorEmail)) throw new ValidationError('Invalid email format', 'authorEmail')
  if (input.parentCommentId !== undefined && !store.comments.get(input.parentCommentId)) throw new NotFoundError('Parent comment', input.parentCommentId)

  const now = nowIso()
  nextCommentSequence(store)
  const comment: BlogComment = {
    id: `cmt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    commentNumber: `CMT-${seq.toString().padStart(6, '0')}`,
    postId: input.postId,
    authorName: input.authorName.trim(),
    body: input.body,
    status: 'pending',
    helpfulCount: 0,
    reportedCount: 0,
    createdAt: now,
    updatedAt: now,
    ...(input.authorEmail !== undefined ? { authorEmail: input.authorEmail } : {}),
    ...(input.parentCommentId !== undefined ? { parentCommentId: input.parentCommentId } : {}),
  }
  store.comments.set(comment.id, comment)
  incrementPostCommentCount(store, input.postId, 1)
  appendBlogEvent(store, 'comment.created', { id: comment.id, postId: comment.postId, status: comment.status })
  return comment
}

export function updateComment(store: BlogStore, id: string, input: UpdateBlogCommentInput): BlogComment {
  const existing = store.comments.get(id)
  if (!existing) throw new NotFoundError('Comment', id)
  if (input.status !== undefined && !isValidCommentStatus(input.status)) throw new ValidationError(`Invalid status: ${input.status}`, 'status')
  if (input.body !== undefined && input.body.trim().length === 0) throw new ValidationError('Comment body cannot be empty', 'body')
  if (input.body !== undefined && input.body.length > BLOG_CONFIG.maxCommentBodyLength) throw new ValidationError(`Comment too long (max ${BLOG_CONFIG.maxCommentBodyLength})`, 'body')

  const newStatus: BlogCommentStatus = input.status ?? existing.status
  const updated: BlogComment = {
    ...existing,
    ...(input.body !== undefined ? { body: input.body } : {}),
    ...(input.status !== undefined ? { status: newStatus } : {}),
    ...(input.moderatedBy !== undefined ? { moderatedBy: input.moderatedBy } : {}),
    updatedAt: nowIso(),
  }
  if (input.status !== undefined && input.status !== existing.status && input.moderatedBy !== undefined) {
    updated.moderatedAt = nowIso()
  }
  store.comments.set(id, updated)
  if (input.status === 'approved' && existing.status !== 'approved') {
    incrementPostCommentCount(store, existing.postId, 0)
  }
  appendBlogEvent(store, 'comment.updated', { id, status: updated.status })
  return updated
}

export function deleteComment(store: BlogStore, id: string): void {
  const existing = store.comments.get(id)
  if (!existing) throw new NotFoundError('Comment', id)
  store.comments.delete(id)
  incrementPostCommentCount(store, existing.postId, -1)
  appendBlogEvent(store, 'comment.deleted', { id, postId: existing.postId })
}

export function approveComment(store: BlogStore, id: string, moderatedBy: string): BlogComment {
  return updateComment(store, id, { status: 'approved', moderatedBy })
}

export function rejectComment(store: BlogStore, id: string, moderatedBy: string): BlogComment {
  return updateComment(store, id, { status: 'rejected', moderatedBy })
}

export function markCommentSpam(store: BlogStore, id: string, moderatedBy: string): BlogComment {
  return updateComment(store, id, { status: 'spam', moderatedBy })
}

export function incrementCommentHelpful(store: BlogStore, id: string): BlogComment {
  const existing = store.comments.get(id)
  if (!existing) throw new NotFoundError('Comment', id)
  const updated: BlogComment = { ...existing, helpfulCount: existing.helpfulCount + 1, updatedAt: nowIso() }
  store.comments.set(id, updated)
  return updated
}

function incrementPostCommentCount(store: BlogStore, postId: string, delta: number): void {
  const post = getPostById(store, postId)
  if (!post) return
  const updated: BlogPost = { ...post, commentCount: Math.max(0, post.commentCount + delta), updatedAt: nowIso() }
  store.posts.set(postId, updated)
}

export function getRelatedPostsForPost(store: BlogStore, id: string, limit: number = 4): BlogPost[] {
  const post = getPostById(store, id)
  if (!post) return []
  const candidates = listPostsByCategory(store, post.categoryCode).filter((p) => p.id !== id && p.status === 'published')
  return candidates.slice(0, limit)
}

export function getPostsByTag(store: BlogStore, tag: string, limit: number = 20): BlogPost[] {
  return listPostsByTag(store, tag).slice(0, limit)
}

export function getPublishedPostsInWindow(store: BlogStore, fromIso: string, toIso: string): BlogPost[] {
  return Array.from(store.posts.values()).filter(
    (p) => p.status === 'published' && p.publishedAt !== undefined && p.publishedAt >= fromIso && p.publishedAt <= toIso,
  )
}

export function getTotalApprovedCommentCountForPost(store: BlogStore, postId: string): number {
  return listCommentsByPost(store, postId).filter((c) => c.status === 'approved').length
}
