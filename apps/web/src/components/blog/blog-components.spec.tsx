import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useBlogStore } from './blog-store'
import { BlogAnalyticsPanel } from './BlogAnalyticsPanel'
import { BlogCategoryList } from './BlogCategoryList'
import { BlogCommentDetail } from './BlogCommentDetail'
import { BlogCommentList } from './BlogCommentList'
import { BlogPage } from './BlogPage'
import { BlogPostDetail } from './BlogPostDetail'
import { BlogPostList } from './BlogPostList'
import { BlogStatusBadge, BlogCommentStatusBadge } from './BlogStatusBadge'
import { BlogTabBar } from './BlogTabBar'
import { ToneBadge } from './ToneBadge'
import { toBlogCategoryView, toBlogCommentView, toBlogPostView } from './blog-helpers'
import { buildBlogSeed } from './blog-test-fixtures'
import { buildBlogAnalytics } from './blog-helpers'

beforeEach(() => {
  _resetForTests()
  useBlogStore.getState().reset()
  useBlogStore.getState().hydrate(buildBlogSeed())
})
afterEach(() => {
  useBlogStore.getState().reset()
})

describe('blog badges', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="OK" tone="success" testId="t1" />)
    expect(screen.getByTestId('t1').getAttribute('data-tone')).toBe('success')
  })

  it('BlogStatusBadge covers all statuses', () => {
    render(<><BlogStatusBadge status="draft" /><BlogStatusBadge status="scheduled" scheduledFor="2099-01-01" /><BlogStatusBadge status="published" /><BlogStatusBadge status="archived" /></>)
    expect(screen.getByTestId('blog-status-draft')).toBeTruthy()
    expect(screen.getByTestId('blog-status-scheduled')).toBeTruthy()
    expect(screen.getByTestId('blog-status-published')).toBeTruthy()
    expect(screen.getByTestId('blog-status-archived')).toBeTruthy()
  })

  it('BlogCommentStatusBadge covers all statuses', () => {
    render(<><BlogCommentStatusBadge status="approved" /><BlogCommentStatusBadge status="pending" /><BlogCommentStatusBadge status="rejected" /><BlogCommentStatusBadge status="spam" /></>)
    expect(screen.getByTestId('blog-comment-status-approved')).toBeTruthy()
    expect(screen.getByTestId('blog-comment-status-pending')).toBeTruthy()
    expect(screen.getByTestId('blog-comment-status-rejected')).toBeTruthy()
    expect(screen.getByTestId('blog-comment-status-spam')).toBeTruthy()
  })
})

describe('blog list components', () => {
  it('BlogPostList renders empty state and list state', () => {
    const { rerender } = render(<BlogPostList posts={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-blog-posts')).toBeTruthy()
    const seed = buildBlogSeed()
    const views = seed.posts.map((p) => toBlogPostView(p, (c) => seed.categories.find((x) => x.code === c)?.name ?? c))
    rerender(<BlogPostList posts={views} selectedId={views[0]?.id ?? null} onSelect={() => undefined} />)
    expect(screen.getByTestId('blog-post-list')).toBeTruthy()
  })

  it('BlogCategoryList renders empty state and list', () => {
    const { rerender } = render(<BlogCategoryList categories={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-blog-categories')).toBeTruthy()
    const seed = buildBlogSeed()
    const views = seed.categories.map(toBlogCategoryView)
    rerender(<BlogCategoryList categories={views} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('blog-category-list')).toBeTruthy()
  })

  it('BlogCommentList renders empty state and list', () => {
    const { rerender } = render(<BlogCommentList comments={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-blog-comments')).toBeTruthy()
    const seed = buildBlogSeed()
    const views = seed.comments.map((c) => toBlogCommentView(c, (id) => seed.posts.find((p) => p.id === id)?.title ?? ''))
    rerender(<BlogCommentList comments={views} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('blog-comment-list')).toBeTruthy()
  })
})

describe('blog detail components', () => {
  it('BlogPostDetail renders empty and populated states', () => {
    const { rerender } = render(<BlogPostDetail post={null} onPublish={() => undefined} onArchive={() => undefined} onSchedule={() => undefined} onDelete={() => undefined} />)
    expect(screen.getByTestId('empty-blog-post-detail')).toBeTruthy()
    const seed = buildBlogSeed()
    const v = toBlogPostView(seed.posts[0]!, (c) => seed.categories.find((x) => x.code === c)?.name ?? c)
    rerender(<BlogPostDetail post={v} onPublish={() => undefined} onArchive={() => undefined} onSchedule={() => undefined} onDelete={() => undefined} />)
    expect(screen.getByTestId('blog-post-detail')).toBeTruthy()
    expect(screen.getByTestId('blog-post-body')).toBeTruthy()
  })

  it('BlogCommentDetail renders empty and populated states', () => {
    const { rerender } = render(<BlogCommentDetail comment={null} onApprove={() => undefined} onReject={() => undefined} onSpam={() => undefined} onHelpful={() => undefined} onDelete={() => undefined} />)
    expect(screen.getByTestId('empty-blog-comment-detail')).toBeTruthy()
    const seed = buildBlogSeed()
    const v = toBlogCommentView(seed.comments[0]!, (id) => seed.posts.find((p) => p.id === id)?.title ?? '')
    rerender(<BlogCommentDetail comment={v} onApprove={() => undefined} onReject={() => undefined} onSpam={() => undefined} onHelpful={() => undefined} onDelete={() => undefined} />)
    expect(screen.getByTestId('blog-comment-detail')).toBeTruthy()
  })

  it('BlogAnalyticsPanel renders summary, metrics, and per-category list', () => {
    const seed = buildBlogSeed()
    const posts = seed.posts.map((p) => toBlogPostView(p, (c) => seed.categories.find((x) => x.code === c)?.name ?? c))
    const cats = seed.categories.map(toBlogCategoryView)
    const cmts = seed.comments.map((c) => toBlogCommentView(c, (id) => seed.posts.find((p) => p.id === id)?.title ?? ''))
    const a = buildBlogAnalytics(posts, cats, cmts)
    render(<BlogAnalyticsPanel analytics={a} />)
    expect(screen.getByTestId('blog-analytics-panel')).toBeTruthy()
    expect(screen.getByTestId('blog-analytics-summary')).toBeTruthy()
    expect(screen.getByTestId('most-viewed-post')).toBeTruthy()
    expect(screen.getByTestId('most-commented-post')).toBeTruthy()
    expect(screen.getByTestId('blog-posts-by-category')).toBeTruthy()
  })
})

describe('BlogTabBar', () => {
  it('renders all tabs and marks active', () => {
    const tabs = [
      { key: 'posts' as const, label: 'Posts', description: 'p', badge: 6 },
      { key: 'categories' as const, label: 'Categories', description: 'c', badge: 3 },
      { key: 'comments' as const, label: 'Comments', description: 'm', badge: 6 },
      { key: 'analytics' as const, label: 'Analytics', description: 'a', badge: 6 },
    ]
    render(<BlogTabBar active="categories" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('blog-tab-bar')).toBeTruthy()
    const cats = screen.getByTestId('tab-categories') as HTMLElement
    expect(cats.getAttribute('data-active')).toBe('true')
  })
})

describe('BlogPage integration', () => {
  it('renders all four tabs and switches to analytics', () => {
    const { container } = render(<BlogPage />)
    expect(screen.getByTestId('blog-page')).toBeTruthy()
    expect(screen.getByTestId('blog-tab-bar')).toBeTruthy()
    expect(screen.getByTestId('blog-post-list')).toBeTruthy()
    act(() => { useBlogStore.getState().setActiveTab('categories') })
    expect(container.textContent).toContain('Categories overview')
    act(() => { useBlogStore.getState().setActiveTab('comments') })
    expect(screen.getByTestId('blog-comment-list')).toBeTruthy()
    act(() => { useBlogStore.getState().setActiveTab('analytics') })
    expect(screen.getByTestId('blog-analytics-panel')).toBeTruthy()
  })

  it('post detail panel updates when a post is selected', () => {
    render(<BlogPage />)
    const s = useBlogStore.getState()
    const firstPost = s.view.posts[0]
    expect(firstPost).toBeDefined()
    if (!firstPost) return
    expect(screen.getByTestId('empty-blog-post-detail')).toBeTruthy()
    act(() => { useBlogStore.getState().setActiveTab('posts') })
    act(() => { useBlogStore.getState().selectPost(firstPost.id) })
    expect(screen.getByTestId('blog-post-detail')).toBeTruthy()
  })

  it('comment detail panel updates when a comment is selected', () => {
    render(<BlogPage />)
    act(() => { useBlogStore.getState().setActiveTab('comments') })
    const s = useBlogStore.getState()
    const first = s.view.comments[0]
    expect(first).toBeDefined()
    if (!first) return
    act(() => { useBlogStore.getState().selectComment(first.id) })
    expect(screen.getByTestId('blog-comment-detail')).toBeTruthy()
  })
})
