'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { BlogAnalyticsPanel } from './BlogAnalyticsPanel'
import { BlogCategoryList } from './BlogCategoryList'
import { BlogCommentDetail } from './BlogCommentDetail'
import { BlogCommentList } from './BlogCommentList'
import { BlogPostDetail } from './BlogPostDetail'
import { BlogPostList } from './BlogPostList'
import { BlogTabBar } from './BlogTabBar'
import { filterBlogCommentsByStatus, filterBlogPostsByCategory, filterBlogPostsByStatus } from './blog-helpers'
import { useBlogStore } from './blog-store'
import type { BlogTabDescriptor } from './blog-types'
import { blogCategoryOptions, blogCommentStatusOptions, blogPostStatusOptions } from './blog-helpers'

export function BlogPage(): JSX.Element {
  const view = useBlogStore((s) => s.view)
  const activeTab = useBlogStore((s) => s.activeTab)
  const setActiveTab = useBlogStore((s) => s.setActiveTab)
  const statusFilter = useBlogStore((s) => s.statusFilter)
  const setStatusFilter = useBlogStore((s) => s.setStatusFilter)
  const commentStatusFilter = useBlogStore((s) => s.commentStatusFilter)
  const setCommentStatusFilter = useBlogStore((s) => s.setCommentStatusFilter)
  const categoryFilter = useBlogStore((s) => s.categoryFilter)
  const setCategoryFilter = useBlogStore((s) => s.setCategoryFilter)
  const searchTerm = useBlogStore((s) => s.searchTerm)
  const setSearchTerm = useBlogStore((s) => s.setSearchTerm)
  const selectedPostId = useBlogStore((s) => s.selectedPostId)
  const selectedCommentId = useBlogStore((s) => s.selectedCommentId)
  const selectPost = useBlogStore((s) => s.selectPost)
  const selectComment = useBlogStore((s) => s.selectComment)

  const tabs = useMemo<BlogTabDescriptor[]>(() => [
    { key: 'posts', label: 'Posts', description: 'Editorial & content', badge: view.posts.length },
    { key: 'categories', label: 'Categories', description: 'Topic taxonomy', badge: view.categories.length },
    { key: 'comments', label: 'Comments', description: 'Moderation queue', badge: view.comments.length },
    { key: 'analytics', label: 'Analytics', description: 'Performance overview', badge: view.posts.length },
  ], [view.posts.length, view.categories.length, view.comments.length])

  const filteredPosts = useMemo(() => {
    const byStatus = filterBlogPostsByStatus(view.posts, statusFilter)
    const byCategory = filterBlogPostsByCategory(byStatus, categoryFilter)
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return byCategory
    return byCategory.filter((p) => p.title.toLowerCase().includes(term) || p.excerpt.toLowerCase().includes(term) || p.tags.some((t) => t.toLowerCase().includes(term)))
  }, [view.posts, statusFilter, categoryFilter, searchTerm])

  const filteredComments = useMemo(() => {
    return filterBlogCommentsByStatus(view.comments, commentStatusFilter)
  }, [view.comments, commentStatusFilter])

  const selectedPost = view.posts.find((p) => p.id === selectedPostId) ?? null
  const selectedComment = view.comments.find((c) => c.id === selectedCommentId) ?? null

  return (
    <div className="flex flex-col gap-4" data-testid="blog-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">Blog & Content</h1>
        <p className="text-sm text-stone-500">Editorial, categorization, and comment moderation for the MERIDIAN publication.</p>
      </header>
      <BlogTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'posts' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-stone-600" htmlFor="blog-search">Search</label>
                <input id="blog-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search title, excerpt, tag…" className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="blog-search-input" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-stone-600">Status</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'draft' | 'scheduled' | 'published' | 'archived')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="blog-status-filter">
                  <option value="all">All</option>
                  {blogPostStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-stone-600">Category</label>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | 'style_guide' | 'sustainability' | 'product_spotlight' | 'behind_the_scenes' | 'lookbook' | 'news' | 'interview')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="blog-category-filter">
                  <option value="all">All</option>
                  {blogCategoryOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <BlogPostList posts={filteredPosts} selectedId={selectedPostId} onSelect={selectPost} />
          </div>
          <div className="lg:col-span-2">
            <BlogPostDetail
              post={selectedPost}
              onPublish={() => { void 0 }}
              onArchive={() => { void 0 }}
              onSchedule={() => { void 0 }}
              onDelete={() => { void 0 }}
            />
          </div>
        </div>
      ) : null}
      {activeTab === 'categories' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BlogCategoryList categories={view.categories} selectedId={null} onSelect={() => { void 0 }} />
          <div className="rounded-md border border-stone-200 bg-white p-5 text-sm text-stone-600">
            <h2 className="text-base font-semibold text-stone-900">Categories overview</h2>
            <p className="mt-2">{view.categories.length} categories. {view.categories.filter((c) => c.active).length} active. Total posts across categories: {view.analytics.totalPosts}.</p>
          </div>
        </div>
      ) : null}
      {activeTab === 'comments' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="rounded-md border border-stone-200 bg-white p-3">
              <label className="text-xs font-medium text-stone-600">Status</label>
              <select value={commentStatusFilter} onChange={(e) => setCommentStatusFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected' | 'spam')} className="mt-1 w-full rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="blog-comment-status-filter">
                <option value="all">All</option>
                {blogCommentStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <BlogCommentList comments={filteredComments} selectedId={selectedCommentId} onSelect={selectComment} />
          </div>
          <div className="lg:col-span-2">
            <BlogCommentDetail
              comment={selectedComment}
              onApprove={() => { void 0 }}
              onReject={() => { void 0 }}
              onSpam={() => { void 0 }}
              onHelpful={() => { void 0 }}
              onDelete={() => { void 0 }}
            />
          </div>
        </div>
      ) : null}
      {activeTab === 'analytics' ? <BlogAnalyticsPanel analytics={view.analytics} /> : null}
    </div>
  )
}
