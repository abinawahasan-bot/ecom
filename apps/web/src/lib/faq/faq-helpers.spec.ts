import { describe, expect, it } from 'vitest'
import {
  computeHelpfulRate,
  formatDate,
  formatDateTime,
  formatLocale,
  formatPercent,
  formatStatus,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isValidCode,
  isValidEmail,
  isValidLocale,
  isValidStatus,
  nowIso,
  searchMatch,
  statusTone,
  truncate,
} from './faq-helpers'

describe('faq-helpers: generators', () => {
  it('generateId / generatePaddedCode / generateRandomToken', () => {
    expect(generateId('x').startsWith('x_')).toBe(true)
    expect(generatePaddedCode('FAQ', 5)).toBe('FAQ-000005')
    const t = generateRandomToken(8)
    expect(t.length).toBe(8)
    expect(t).toMatch(/^[A-Z0-9]+$/)
  })
  it('nowIso returns ISO string', () => {
    expect(typeof nowIso()).toBe('string')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('faq-helpers: validators', () => {
  it('validates status, locale, email, code', () => {
    expect(isValidStatus('published')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidLocale('en')).toBe(true)
    expect(isValidLocale('xx')).toBe(false)
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('bad')).toBe(false)
    expect(isValidCode('lowercase_with_under')).toBe(true)
    expect(isValidCode('Bad')).toBe(false)
  })
})

describe('faq-helpers: formatters', () => {
  it('formatDate / DateTime fallback em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
  })
  it('formatStatus / Locale / Percent', () => {
    expect(formatStatus('draft')).toBe('Draft')
    expect(formatStatus('published')).toBe('Published')
    expect(formatStatus('archived')).toBe('Archived')
    expect(formatLocale('en')).toBe('English')
    expect(formatLocale('ja')).toBe('Japanese')
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(-0.1)).toBe('0%')
    expect(formatPercent(2)).toBe('100%')
  })
  it('statusTone', () => {
    expect(statusTone('published')).toBe('success')
    expect(statusTone('draft')).toBe('warning')
    expect(statusTone('archived')).toBe('neutral')
  })
  it('truncate', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence here', 10).length).toBe(10)
  })
})

describe('faq-helpers: search / compute', () => {
  it('searchMatch matches question, answer, tags, keywords', () => {
    const item = { question: 'How do I return?', answer: 'Visit our returns page', tags: ['returns'], searchKeywords: ['refund'] }
    expect(searchMatch(item, 'return')).toBe(true)
    expect(searchMatch(item, 'returns')).toBe(true)
    expect(searchMatch(item, 'refund')).toBe(true)
    expect(searchMatch(item, 'xyz')).toBe(false)
    expect(searchMatch(item, '')).toBe(true)
  })
  it('computeHelpfulRate', () => {
    expect(computeHelpfulRate(8, 2)).toBe(0.8)
    expect(computeHelpfulRate(0, 0)).toBe(0)
  })
})
