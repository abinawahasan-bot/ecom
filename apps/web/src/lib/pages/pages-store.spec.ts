import { describe, expect, it } from 'vitest'
import {
  appendPagesAudit,
  createPagesStore,
  getStaticPageById,
  getStaticPageBySlug,
  listAllStaticPages,
  listNavigationPages,
  listPublishedStaticPages,
  listStaticPagesByParent,
  listStaticPagesByStatus,
  listStaticPagesByTemplate,
  listTopStaticPagesByViews,
  nextStaticPageSequence,
} from './pages-store'
import type { StaticPage } from './pages-types'

function page(overrides: Partial<StaticPage> = {}): StaticPage {
  return {
    id: 'p1', pageNumber: 'PGE-000001', slug: 'about', title: 'About', excerpt: 'About us',
    content: 'We are great.', status: 'published', template: 'about',
    sections: [], authorEmail: 'a@b.co', viewCount: 0, shareCount: 0,
    searchKeywords: [], seoTitle: 'About', seoDescription: 'About us', seoKeywords: [],
    relatedPageIds: [], availableLocales: ['en'],
    createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('pages-store', () => {
  it('createPagesStore empty', () => {
    const s = createPagesStore()
    expect(s.pages.size).toBe(0)
    expect(s.sequence).toBe(0)
    expect(s.auditLog).toEqual([])
  })

  it('sequences', () => {
    const s = createPagesStore()
    expect(nextStaticPageSequence(s)).toBe(1)
    expect(nextStaticPageSequence(s)).toBe(2)
  })

  it('getStaticPageById and BySlug', () => {
    const s = createPagesStore()
    s.pages.set('a', page({ id: 'a', slug: 'about-us' }))
    expect(getStaticPageById(s, 'a')?.title).toBe('About')
    expect(getStaticPageById(s, 'nope')).toBeUndefined()
    expect(getStaticPageBySlug(s, 'about-us')?.id).toBe('a')
    expect(getStaticPageBySlug(s, 'nope')).toBeUndefined()
  })

  it('listAllStaticPages sorts by updatedAt desc', () => {
    const s = createPagesStore()
    s.pages.set('a', page({ id: 'a', updatedAt: '2025-01-01T00:00:00.000Z' }))
    s.pages.set('b', page({ id: 'b', updatedAt: '2025-01-02T00:00:00.000Z' }))
    expect(listAllStaticPages(s).map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('listByStatus / Published / Template / Parent', () => {
    const s = createPagesStore()
    s.pages.set('a', page({ id: 'a', status: 'published', template: 'about' }))
    s.pages.set('b', page({ id: 'b', status: 'draft', template: 'contact' }))
    s.pages.set('c', page({ id: 'c', status: 'published', template: 'about', parentId: 'a' }))
    expect(listStaticPagesByStatus(s, 'published').length).toBe(2)
    expect(listPublishedStaticPages(s).length).toBe(2)
    expect(listStaticPagesByTemplate(s, 'about').length).toBe(2)
    expect(listStaticPagesByParent(s, 'a').length).toBe(1)
  })

  it('listTopStaticPagesByViews / listNavigationPages', () => {
    const s = createPagesStore()
    s.pages.set('a', page({ id: 'a', viewCount: 100 }))
    s.pages.set('b', page({ id: 'b', viewCount: 50, parentId: 'a' }))
    s.pages.set('c', page({ id: 'c', viewCount: 25, status: 'draft' }))
    expect(listTopStaticPagesByViews(s, 2).map((p) => p.id)).toEqual(['a', 'b'])
    expect(listNavigationPages(s).map((p) => p.id)).toEqual(['a'])
  })

  it('appendPagesAudit', () => {
    const s = createPagesStore()
    appendPagesAudit(s, 'pages.page_created', { id: 'x' })
    expect(s.auditLog.length).toBe(1)
    expect(s.auditLog[0]?.type).toBe('pages.page_created')
  })
})
