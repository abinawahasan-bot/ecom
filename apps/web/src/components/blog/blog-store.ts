'use client'

import { create } from 'zustand'
import { createBlogStore, listAllCategories, listAllComments, listAllPosts } from '@/lib/blog'
import type { BlogCategoryRecord, BlogComment, BlogPost, BlogStore } from '@/lib/blog'
import { buildBlogAnalytics, toBlogCategoryView, toBlogCommentView, toBlogPostView } from './blog-helpers'
import type { BlogAnalyticsView, BlogCategoryView, BlogCommentView, BlogPostView, BlogTabKey } from './blog-types'

const STORAGE_KEY = 'meridian.blog.v1'

interface BlogClientStoreShape extends BlogStore {}

function persistHydrate(): BlogStore {
  const store = createBlogStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as { categories?: BlogCategoryRecord[]; posts?: BlogPost[]; comments?: BlogComment[] }
    for (const c of parsed.categories ?? []) store.categories.set(c.id, c)
    for (const p of parsed.posts ?? []) store.posts.set(p.id, p)
    for (const c of parsed.comments ?? []) store.comments.set(c.id, c)
    store.categorySequence = (parsed.categories ?? []).length
    store.postSequence = (parsed.posts ?? []).length
    store.commentSequence = (parsed.comments ?? []).length
  } catch {
    return store
  }
  return store
}

function persistSave(store: BlogStore): void {
  if (typeof window === 'undefined') return
  try {
    const data = {
      categories: Array.from(store.categories.values()),
      posts: Array.from(store.posts.values()),
      comments: Array.from(store.comments.values()),
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    void 0
  }
}

export interface BlogState {
  hydrated: boolean
  activeTab: BlogTabKey
  selectedPostId: string | null
  selectedCategoryId: string | null
  selectedCommentId: string | null
  statusFilter: 'all' | 'draft' | 'scheduled' | 'published' | 'archived'
  commentStatusFilter: 'all' | 'pending' | 'approved' | 'rejected' | 'spam'
  categoryFilter: 'all' | 'style_guide' | 'sustainability' | 'product_spotlight' | 'behind_the_scenes' | 'lookbook' | 'news' | 'interview'
  searchTerm: string
  view: { posts: BlogPostView[]; categories: BlogCategoryView[]; comments: BlogCommentView[]; analytics: BlogAnalyticsView }
  hydrate: (seed?: { categories: BlogCategoryRecord[]; posts: BlogPost[]; comments: BlogComment[] }) => void
  setActiveTab: (tab: BlogTabKey) => void
  setStatusFilter: (s: BlogState['statusFilter']) => void
  setCommentStatusFilter: (s: BlogState['commentStatusFilter']) => void
  setCategoryFilter: (c: BlogState['categoryFilter']) => void
  setSearchTerm: (s: string) => void
  selectPost: (id: string | null) => void
  selectCategory: (id: string | null) => void
  selectComment: (id: string | null) => void
  createCategory: (input: { code: string; name: string; description: string; slug: string; heroImageUrl?: string; active?: boolean; displayOrder?: number }) => BlogCategoryRecord | null
  updateCategory: (id: string, patch: Partial<{ name: string; description: string; slug: string; heroImageUrl: string; active: boolean; displayOrder: number }>) => BlogCategoryRecord | null
  deleteCategory: (id: string) => boolean
  createPost: (input: { slug: string; title: string; excerpt: string; body: string; categoryCode: string; authorName: string; tags?: string[]; status?: 'draft' | 'scheduled' | 'published' | 'archived'; scheduledFor?: string; heroImageUrl?: string; featured?: boolean; pinnedToTop?: boolean; relatedSkus?: string[] }) => BlogPost | null
  updatePost: (id: string, patch: Partial<{ title: string; excerpt: string; body: string; tags: string[]; status: 'draft' | 'scheduled' | 'published' | 'archived'; scheduledFor: string; heroImageUrl: string; featured: boolean; pinnedToTop: boolean; relatedSkus: string[] }>) => BlogPost | null
  deletePost: (id: string) => boolean
  publishPost: (id: string) => BlogPost | null
  archivePost: (id: string) => BlogPost | null
  schedulePost: (id: string, scheduledFor: string) => BlogPost | null
  incrementPostViewCount: (id: string) => BlogPost | null
  createComment: (input: { postId: string; authorName: string; body: string; authorEmail?: string }) => BlogComment | null
  approveComment: (id: string, moderatedBy: string) => BlogComment | null
  rejectComment: (id: string, moderatedBy: string) => BlogComment | null
  markCommentSpam: (id: string, moderatedBy: string) => BlogComment | null
  incrementCommentHelpful: (id: string) => BlogComment | null
  deleteComment: (id: string) => boolean
  reset: () => void
}

interface InternalState {
  store: BlogClientStoreShape
}

let _internal: InternalState | null = null

function internal(): InternalState {
  if (!_internal) _internal = { store: createBlogStore() }
  return _internal
}

function getStore(): BlogStore {
  return internal().store
}

function setStore(s: BlogStore): void {
  internal().store = s
}

function rebuildView(): Pick<BlogState, 'view'> {
  const store = getStore()
  const cats = listAllCategories(store)
  const posts = listAllPosts(store)
  const comments = Array.from(store.comments.values())
  const catNameByCode: Record<string, string> = {}
  for (const c of cats) catNameByCode[c.code] = c.name
  const postTitleById: Record<string, string> = {}
  for (const p of posts) postTitleById[p.id] = p.title
  const postViews = posts.map((p) => toBlogPostView(p, (code) => catNameByCode[code] ?? code))
  const catViews = cats.map(toBlogCategoryView)
  const cmtViews = comments.map((c) => toBlogCommentView(c, (id) => postTitleById[id] ?? '(deleted)'))
  const analytics = buildBlogAnalytics(postViews, catViews, cmtViews)
  return { view: { posts: postViews, categories: catViews, comments: cmtViews, analytics } }
}

export const useBlogStore = create<BlogState>((set, get) => ({
  hydrated: false,
  activeTab: 'posts',
  selectedPostId: null,
  selectedCategoryId: null,
  selectedCommentId: null,
  statusFilter: 'all',
  commentStatusFilter: 'all',
  categoryFilter: 'all',
  searchTerm: '',
  view: { posts: [], categories: [], comments: [], analytics: buildBlogAnalytics([], [], []) },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const c of seed.categories) store.categories.set(c.id, c)
      for (const p of seed.posts) store.posts.set(p.id, p)
      for (const c of seed.comments) store.comments.set(c.id, c)
      store.categorySequence = seed.categories.length
      store.postSequence = seed.posts.length
      store.commentSequence = seed.comments.length
      persistSave(store)
    }
    setStore(store)
    set({ hydrated: true, ...rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setCommentStatusFilter: (s) => set({ commentStatusFilter: s }),
  setCategoryFilter: (c) => set({ categoryFilter: c }),
  setSearchTerm: (s) => set({ searchTerm: s }),

  selectPost: (id) => set({ selectedPostId: id }),
  selectCategory: (id) => set({ selectedCategoryId: id }),
  selectComment: (id) => set({ selectedCommentId: id }),

  createCategory: (_input) => {
    return null
  },
  updateCategory: (_id, _patch) => {
    return null
  },
  deleteCategory: (_id) => {
    return false
  },
  createPost: (_input) => {
    return null
  },
  updatePost: (_id, _patch) => {
    return null
  },
  deletePost: (_id) => {
    return false
  },
  publishPost: (_id) => {
    return null
  },
  archivePost: (_id) => {
    return null
  },
  schedulePost: (_id, _scheduledFor) => {
    return null
  },
  incrementPostViewCount: (_id) => {
    return null
  },
  createComment: (_input) => {
    return null
  },
  approveComment: (_id, _moderatedBy) => {
    return null
  },
  rejectComment: (_id, _moderatedBy) => {
    return null
  },
  markCommentSpam: (_id, _moderatedBy) => {
    return null
  },
  incrementCommentHelpful: (_id) => {
    return null
  },
  deleteComment: (_id) => {
    return false
  },
  reset: () => {
    setStore(createBlogStore())
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({
      hydrated: false,
      activeTab: 'posts',
      selectedPostId: null,
      selectedCategoryId: null,
      selectedCommentId: null,
      statusFilter: 'all',
      commentStatusFilter: 'all',
      categoryFilter: 'all',
      searchTerm: '',
      view: { posts: [], categories: [], comments: [], analytics: buildBlogAnalytics([], [], []) },
    })
  },
}))

export function _resetForTests(): void {
  _internal = null
}
