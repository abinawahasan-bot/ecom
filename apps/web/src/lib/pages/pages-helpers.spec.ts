import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatPercent,
  formatSectionType,
  formatStatus,
  formatTemplate,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isValidEmail,
  isValidLocale,
  isValidSectionType,
  isValidSlug,
  isValidStatus,
  isValidTemplate,
  nowIso,
  readingTimeMinutes,
  searchMatch,
  sortSections,
  statusTone,
  truncate,
  wordCount,
} from './pages-helpers'

describe('pages-helpers: generators', () => {
  it('generateId / generatePaddedCode / generateRandomToken', () => {
    expect(generateId('x').startsWith('x_')).toBe(true)
    expect(generatePaddedCode('PGE', 5)).toBe('PGE-000005')
    const t = generateRandomToken(8)
    expect(t.length).toBe(8)
    expect(t).toMatch(/^[A-Z0-9]+$/)
  })
  it('nowIso returns ISO string', () => {
    expect(typeof nowIso()).toBe('string')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('pages-helpers: validators', () => {
  it('validates status, template, email, slug, locale, sectionType', () => {
    expect(isValidStatus('published')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidTemplate('about')).toBe(true)
    expect(isValidTemplate('xx')).toBe(false)
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('bad')).toBe(false)
    expect(isValidSlug('lowercase-with-dash')).toBe(true)
    expect(isValidSlug('Bad')).toBe(false)
    expect(isValidLocale('en')).toBe(true)
    expect(isValidLocale('eng')).toBe(false)
    expect(isValidSectionType('hero')).toBe(true)
    expect(isValidSectionType('xx')).toBe(false)
  })
})

describe('pages-helpers: formatters', () => {
  it('formatDate / DateTime fallback em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
  })
  it('formatStatus / Template / SectionType', () => {
    expect(formatStatus('draft')).toBe('Draft')
    expect(formatStatus('published')).toBe('Published')
    expect(formatStatus('archived')).toBe('Archived')
    expect(formatTemplate('about')).toBe('About')
    expect(formatTemplate('size_guide')).toBe('Size Guide')
    expect(formatSectionType('press_release')).toBe('Press Release')
    expect(formatSectionType('rich_text')).toBe('Rich Text')
  })
  it('statusTone', () => {
    expect(statusTone('published')).toBe('success')
    expect(statusTone('draft')).toBe('warning')
    expect(statusTone('archived')).toBe('neutral')
  })
  it('truncate / wordCount / readingTime / formatPercent', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence here', 10).length).toBe(10)
    expect(wordCount('hello world')).toBe(2)
    expect(wordCount('')).toBe(0)
    expect(readingTimeMinutes('')).toBe(1)
    expect(readingTimeMinutes('word '.repeat(2000))).toBe(10)
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(2)).toBe('100%')
  })
  it('sortSections orders by order field', () => {
    const sections = [
      { id: 'a', type: 'body' as const, title: 'A', body: '', metadata: {}, order: 3 },
      { id: 'b', type: 'body' as const, title: 'B', body: '', metadata: {}, order: 1 },
      { id: 'c', type: 'body' as const, title: 'C', body: '', metadata: {}, order: 2 },
    ]
    expect(sortSections(sections).map((s) => s.id)).toEqual(['b', 'c', 'a'])
  })
  it('searchMatch', () => {
    const page = { title: 'About Us', content: 'We are great', excerpt: 'About', seoKeywords: ['about'], searchKeywords: ['company'] }
    expect(searchMatch(page, 'about')).toBe(true)
    expect(searchMatch(page, 'company')).toBe(true)
    expect(searchMatch(page, 'xyz')).toBe(false)
    expect(searchMatch(page, '')).toBe(true)
  })
})
