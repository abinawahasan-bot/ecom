import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { _resetForTests, useBlogStore } from './blog-store'
import { blogSampleCategories, blogSampleComments, blogSamplePosts } from './blog-sample-data'

describe('useBlogStore', () => {
  beforeEach(() => {
    _resetForTests()
    useBlogStore.getState().reset()
  })
  afterEach(() => {
    useBlogStore.getState().reset()
  })

  it('starts empty before hydrate', () => {
    const s = useBlogStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.posts).toEqual([])
    expect(s.view.categories).toEqual([])
    expect(s.view.comments).toEqual([])
  })

  it('hydrate populates store and view', () => {
    useBlogStore.getState().hydrate({ categories: blogSampleCategories, posts: blogSamplePosts, comments: blogSampleComments })
    const s = useBlogStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.posts.length).toBe(blogSamplePosts.length)
    expect(s.view.categories.length).toBe(blogSampleCategories.length)
    expect(s.view.comments.length).toBe(blogSampleComments.length)
  })

  it('setActiveTab, setStatusFilter, setCommentStatusFilter, setCategoryFilter, setSearchTerm update state', () => {
    useBlogStore.getState().setActiveTab('analytics')
    expect(useBlogStore.getState().activeTab).toBe('analytics')
    useBlogStore.getState().setStatusFilter('draft')
    expect(useBlogStore.getState().statusFilter).toBe('draft')
    useBlogStore.getState().setCommentStatusFilter('approved')
    expect(useBlogStore.getState().commentStatusFilter).toBe('approved')
    useBlogStore.getState().setCategoryFilter('style_guide')
    expect(useBlogStore.getState().categoryFilter).toBe('style_guide')
    useBlogStore.getState().setSearchTerm('hello')
    expect(useBlogStore.getState().searchTerm).toBe('hello')
  })

  it('selectPost, selectCategory, selectComment update state', () => {
    useBlogStore.getState().selectPost('p1')
    expect(useBlogStore.getState().selectedPostId).toBe('p1')
    useBlogStore.getState().selectCategory('c1')
    expect(useBlogStore.getState().selectedCategoryId).toBe('c1')
    useBlogStore.getState().selectComment('m1')
    expect(useBlogStore.getState().selectedCommentId).toBe('m1')
  })

  it('mutation stubs return null/false in client store', () => {
    expect(useBlogStore.getState().createCategory({ code: 'style_guide', name: 'X', description: '', slug: 'x' })).toBeNull()
    expect(useBlogStore.getState().createPost({ slug: 's', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toBeNull()
    expect(useBlogStore.getState().deletePost('nope')).toBe(false)
  })

  it('reset clears view back to empty analytics', () => {
    useBlogStore.getState().hydrate({ categories: blogSampleCategories, posts: blogSamplePosts, comments: blogSampleComments })
    useBlogStore.getState().reset()
    const s = useBlogStore.getState()
    expect(s.view.posts).toEqual([])
    expect(s.view.analytics.totalPosts).toBe(0)
  })
})
