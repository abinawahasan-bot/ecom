import { describe, expect, it } from 'vitest'
import { PAGES_CONFIG } from './pages-config'

describe('PAGES_CONFIG', () => {
  it('exposes enums', () => {
    expect(PAGES_CONFIG.statuses.length).toBe(3)
    expect(PAGES_CONFIG.templates.length).toBe(18)
    expect(PAGES_CONFIG.sectionTypes.length).toBe(15)
  })

  it('validators', () => {
    expect(PAGES_CONFIG.isValidStatus('published')).toBe(true)
    expect(PAGES_CONFIG.isValidStatus('xx')).toBe(false)
    expect(PAGES_CONFIG.isValidTemplate('about')).toBe(true)
    expect(PAGES_CONFIG.isValidTemplate('xx')).toBe(false)
    expect(PAGES_CONFIG.isValidEmail('a@b.co')).toBe(true)
    expect(PAGES_CONFIG.isValidEmail('bad')).toBe(false)
    expect(PAGES_CONFIG.isValidSlug('about-us')).toBe(true)
    expect(PAGES_CONFIG.isValidSlug('Bad')).toBe(false)
    expect(PAGES_CONFIG.isValidSlug('with space')).toBe(false)
    expect(PAGES_CONFIG.isValidLocale('en')).toBe(true)
    expect(PAGES_CONFIG.isValidLocale('eng')).toBe(false)
  })

  it('limits', () => {
    expect(PAGES_CONFIG.maxTitleLength).toBeGreaterThan(0)
    expect(PAGES_CONFIG.maxSlugLength).toBeGreaterThan(0)
    expect(PAGES_CONFIG.maxContentLength).toBeGreaterThan(0)
    expect(PAGES_CONFIG.maxSectionsPerPage).toBeGreaterThan(0)
  })
})
