import { describe, expect, it } from 'vitest'
import {
  addDaysIso,
  addMinutesIso,
  commentStatusTone,
  daysBetween,
  estimateReadingMinutes,
  formatCategory,
  formatCommentStatus,
  formatDate,
  formatDateTime,
  formatPercent,
  formatStatus,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isInWindow,
  isPublishedAt,
  isValidCategory,
  isValidCommentStatus,
  isValidEmail,
  isValidSlug,
  isValidStatus,
  nowIso,
  statusTone,
  summarizeExcerpt,
  wordsFromBody,
} from './blog-helpers'

describe('blog-helpers', () => {
  it('generates unique ids with prefix', () => {
    const a = generateId('x')
    expect(a.startsWith('x_')).toBe(true)
  })

  it('formats nowIso and shifts time', () => {
    const now = nowIso()
    expect(typeof now).toBe('string')
    const later = addMinutesIso(now, 30)
    expect(new Date(later).getTime()).toBe(new Date(now).getTime() + 30 * 60_000)
    const later2 = addDaysIso(now, 7)
    expect(new Date(later2).getTime()).toBe(new Date(now).getTime() + 7 * 86_400_000)
  })

  it('computes daysBetween', () => {
    const a = '2025-01-01T00:00:00.000Z'
    const b = '2025-01-11T00:00:00.000Z'
    expect(daysBetween(a, b)).toBe(10)
  })

  it('counts words and estimates reading minutes', () => {
    expect(wordsFromBody('')).toBe(0)
    expect(wordsFromBody('   ')).toBe(0)
    expect(wordsFromBody('one two three')).toBe(3)
    expect(estimateReadingMinutes('word '.repeat(200).trim())).toBe(1)
    expect(estimateReadingMinutes('word '.repeat(800).trim())).toBe(4)
    expect(estimateReadingMinutes('')).toBe(1)
  })

  it('validates slugs', () => {
    expect(isValidSlug('foo-bar')).toBe(true)
    expect(isValidSlug('foo-2')).toBe(true)
    expect(isValidSlug('foo')).toBe(true)
    expect(isValidSlug('-foo')).toBe(false)
    expect(isValidSlug('Foo-Bar')).toBe(false)
    expect(isValidSlug('foo bar')).toBe(false)
  })

  it('validates categories / statuses / comment statuses', () => {
    expect(isValidCategory('style_guide')).toBe(true)
    expect(isValidCategory('nope')).toBe(false)
    expect(isValidStatus('draft')).toBe(true)
    expect(isValidStatus('garbage')).toBe(false)
    expect(isValidCommentStatus('pending')).toBe(true)
    expect(isValidCommentStatus('weird')).toBe(false)
  })

  it('validates email', () => {
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('@b.co')).toBe(false)
    expect(isValidEmail('a@.co')).toBe(false)
  })

  it('isPublishedAt compares timestamps', () => {
    const at = '2025-01-10T00:00:00.000Z'
    expect(isPublishedAt('2025-01-09T00:00:00.000Z', at)).toBe(true)
    expect(isPublishedAt('2025-01-11T00:00:00.000Z', at)).toBe(false)
    expect(isPublishedAt(undefined, at)).toBe(false)
  })

  it('isInWindow', () => {
    const at = '2025-01-10T00:00:00.000Z'
    expect(isInWindow(undefined, undefined, at)).toBe(true)
    expect(isInWindow('2025-01-01T00:00:00.000Z', undefined, at)).toBe(true)
    expect(isInWindow(undefined, '2025-01-01T00:00:00.000Z', at)).toBe(false)
    expect(isInWindow('2025-01-20T00:00:00.000Z', undefined, at)).toBe(false)
  })

  it('formatDate and formatDateTime fallback to em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDateTime('not-a-date')).toBe('—')
    const d = formatDate('2025-01-01T00:00:00.000Z')
    expect(typeof d).toBe('string')
    expect(d.length).toBeGreaterThan(2)
  })

  it('formatStatus / statusTone / formatCategory / formatCommentStatus / commentStatusTone', () => {
    expect(formatStatus('draft')).toBe('Draft')
    expect(formatStatus('published')).toBe('Published')
    expect(statusTone('published')).toBe('success')
    expect(statusTone('scheduled')).toBe('info')
    expect(statusTone('archived')).toBe('neutral')
    expect(statusTone('draft')).toBe('warning')
    expect(formatCategory('product_spotlight')).toBe('Product Spotlight')
    expect(formatCommentStatus('approved')).toBe('Approved')
    expect(commentStatusTone('approved')).toBe('success')
    expect(commentStatusTone('pending')).toBe('warning')
    expect(commentStatusTone('spam')).toBe('danger')
    expect(commentStatusTone('rejected')).toBe('neutral')
  })

  it('formatPercent clamps between 0 and 1', () => {
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(-0.5)).toBe('0%')
    expect(formatPercent(2)).toBe('100%')
  })

  it('generatePaddedCode and generateRandomToken', () => {
    expect(generatePaddedCode('X', 5)).toBe('X-000005')
    expect(generatePaddedCode('X', 5, 3)).toBe('X-005')
    const token = generateRandomToken(10)
    expect(token.length).toBe(10)
    expect(/^[A-Z0-9]+$/.test(token)).toBe(true)
  })

  it('summarizeExcerpt truncates with ellipsis', () => {
    const short = 'a b c'
    expect(summarizeExcerpt(short, 50)).toBe('a b c')
    const long = 'word '.repeat(500)
    const out = summarizeExcerpt(long, 80)
    expect(out.length).toBeLessThanOrEqual(80)
    expect(out.endsWith('…')).toBe(true)
  })

  it('summarizeExcerpt strips markdown', () => {
    expect(summarizeExcerpt('## Hello **world**', 100)).toBe('Hello world')
  })
})
