import { describe, expect, it } from 'vitest'
import { FAQ_CONFIG } from './faq-config'

describe('FAQ_CONFIG', () => {
  it('exposes enums and defaults', () => {
    expect(FAQ_CONFIG.statuses.length).toBe(3)
    expect(FAQ_CONFIG.locales.length).toBe(5)
    expect(FAQ_CONFIG.defaultLocale).toBe('en')
    expect(FAQ_CONFIG.defaultCategoryCodes.length).toBe(6)
  })

  it('validators', () => {
    expect(FAQ_CONFIG.isValidStatus('published')).toBe(true)
    expect(FAQ_CONFIG.isValidStatus('xx')).toBe(false)
    expect(FAQ_CONFIG.isValidLocale('en')).toBe(true)
    expect(FAQ_CONFIG.isValidLocale('xx')).toBe(false)
    expect(FAQ_CONFIG.isValidEmail('a@b.co')).toBe(true)
    expect(FAQ_CONFIG.isValidEmail('bad')).toBe(false)
    expect(FAQ_CONFIG.isValidCode('lowercase_with_under')).toBe(true)
    expect(FAQ_CONFIG.isValidCode('Bad')).toBe(false)
  })

  it('limits', () => {
    expect(FAQ_CONFIG.maxQuestionLength).toBeGreaterThan(0)
    expect(FAQ_CONFIG.maxAnswerLength).toBeGreaterThan(0)
    expect(FAQ_CONFIG.maxTagsPerItem).toBeGreaterThan(0)
  })
})
