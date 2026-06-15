import { describe, expect, it } from 'vitest'
import { archiveStaticPage, createStaticPage, deleteStaticPage, getPagesStats, publishStaticPage, searchStaticPages, trackStaticPageShare, trackStaticPageView, unpublishStaticPage, updateStaticPage } from './pages-service'
import { createPagesStore } from './pages-store'

const baseInput = {
  slug: 'about',
  title: 'About Us',
  excerpt: 'Learn about our company.',
  content: 'MERIDIAN crafts considered essentials from sustainable materials. Founded in 2018, we believe in timeless design, ethical production, and circular fashion.',
  template: 'about' as const,
  authorEmail: 'team@meridian.test',
}

describe('pages-service: create / update / delete', () => {
  it('createStaticPage validates and persists', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, baseInput)
    expect(p.pageNumber).toBe('PGE-000001')
    expect(p.status).toBe('draft')
    expect(p.sections).toEqual([])
    expect(p.seoTitle).toBe('About Us')
    expect(p.seoDescription).toBe('Learn about our company.')
  })
  it('createStaticPage rejects invalid', () => {
    const s = createPagesStore()
    expect(() => createStaticPage(s, { ...baseInput, slug: '' })).toThrow(/required/i)
    expect(() => createStaticPage(s, { ...baseInput, slug: 'Bad Slug' })).toThrow(/lowercase/i)
    expect(() => createStaticPage(s, { ...baseInput, title: '' })).toThrow(/required/i)
    expect(() => createStaticPage(s, { ...baseInput, excerpt: '' })).toThrow(/required/i)
    expect(() => createStaticPage(s, { ...baseInput, content: '' })).toThrow(/required/i)
    expect(() => createStaticPage(s, { ...baseInput, template: 'xx' as 'about' })).toThrow(/template/i)
    expect(() => createStaticPage(s, { ...baseInput, authorEmail: 'bad' })).toThrow(/email/i)
    expect(() => createStaticPage(s, { ...baseInput, scheduledFor: '2020-01-01' })).toThrow(/future/i)
    expect(() => createStaticPage(s, { ...baseInput, title: 'x'.repeat(300) })).toThrow(/too long/i)
  })
  it('createStaticPage rejects duplicate slug', () => {
    const s = createPagesStore()
    createStaticPage(s, baseInput)
    expect(() => createStaticPage(s, baseInput)).toThrow(/exists/i)
  })
  it('createStaticPage validates sections', () => {
    const s = createPagesStore()
    expect(() => createStaticPage(s, {
      ...baseInput, sections: [{
        id: 's1', type: 'body' as const, title: 'A', body: 'body', metadata: {}, order: 1,
        ctaLabel: 'Click',
      }],
    })).toThrow(/ctaUrl/i)
  })
  it('updateStaticPage merges and validates', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, baseInput)
    const u = updateStaticPage(s, p.id, { title: 'Updated', seoTitle: 'New SEO' })
    expect(u.title).toBe('Updated')
    expect(u.seoTitle).toBe('New SEO')
  })
  it('updateStaticPage 404 and validation', () => {
    const s = createPagesStore()
    expect(() => updateStaticPage(s, 'nope', { title: 'X' })).toThrow(/not found/i)
    const p = createStaticPage(s, baseInput)
    expect(() => updateStaticPage(s, p.id, { title: '' })).toThrow(/empty/i)
    expect(() => updateStaticPage(s, p.id, { slug: 'Bad' })).toThrow(/slug/i)
  })
  it('deleteStaticPage removes or 409s for children', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, baseInput)
    const child = createStaticPage(s, { ...baseInput, slug: 'child', title: 'Child', parentId: p.id })
    expect(() => deleteStaticPage(s, p.id)).toThrow(/children/i)
    deleteStaticPage(s, child.id)
    deleteStaticPage(s, p.id)
    expect(s.pages.size).toBe(0)
  })
})

describe('pages-service: state transitions', () => {
  it('publish / unpublish / archive from valid states', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, baseInput)
    expect(publishStaticPage(s, p.id).status).toBe('published')
    expect(unpublishStaticPage(s, p.id).status).toBe('draft')
    expect(publishStaticPage(s, p.id).status).toBe('published')
    expect(archiveStaticPage(s, p.id).status).toBe('archived')
  })
  it('cannot publish from archived without going through draft', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, { ...baseInput, status: 'archived' })
    expect(() => publishStaticPage(s, p.id)).toThrow(/transition/i)
  })
})

describe('pages-service: tracking & search & stats', () => {
  it('trackStaticPageView / Share increment and 404s', () => {
    const s = createPagesStore()
    const p = createStaticPage(s, baseInput)
    expect(trackStaticPageView(s, p.id).viewCount).toBe(1)
    expect(trackStaticPageShare(s, p.id).shareCount).toBe(1)
    expect(() => trackStaticPageView(s, 'nope')).toThrow(/not found/i)
  })
  it('searchStaticPages returns matches', () => {
    const s = createPagesStore()
    createStaticPage(s, { ...baseInput, status: 'published' })
    createStaticPage(s, { ...baseInput, slug: 'sustainability', title: 'Sustainability', content: 'We are committed to sustainability.', status: 'published' })
    expect(searchStaticPages(s, 'sustainability').length).toBe(1)
    expect(searchStaticPages(s, 'xyz').length).toBe(0)
  })
  it('getPagesStats aggregates', () => {
    const s = createPagesStore()
    createStaticPage(s, { ...baseInput, status: 'published', sections: [{ id: 's1', type: 'body', title: 'A', body: 'b', metadata: {}, order: 1 }] })
    createStaticPage(s, { ...baseInput, slug: 'contact', title: 'Contact', status: 'draft' })
    const stats = getPagesStats(s)
    expect(stats.total).toBe(2)
    expect(stats.published).toBe(1)
    expect(stats.draft).toBe(1)
    expect(stats.totalSections).toBe(1)
    expect(stats.byTemplate.length).toBeGreaterThan(0)
  })
})
