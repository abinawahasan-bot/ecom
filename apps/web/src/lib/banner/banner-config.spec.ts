import { describe, expect, it } from 'vitest'
import { BANNER_CONFIG } from './banner-config'

describe('BANNER_CONFIG', () => {
  it('has all expected placements and types', () => {
    expect(BANNER_CONFIG.placements.length).toBe(10)
    expect(BANNER_CONFIG.types.length).toBe(8)
    expect(BANNER_CONFIG.statuses.length).toBe(6)
    expect(BANNER_CONFIG.audiences.length).toBe(8)
  })

  it('validates placement, type, status, audience', () => {
    expect(BANNER_CONFIG.isValidPlacement('homepage_hero')).toBe(true)
    expect(BANNER_CONFIG.isValidPlacement('random')).toBe(false)
    expect(BANNER_CONFIG.isValidType('carousel')).toBe(true)
    expect(BANNER_CONFIG.isValidType('xx')).toBe(false)
    expect(BANNER_CONFIG.isValidStatus('active')).toBe(true)
    expect(BANNER_CONFIG.isValidStatus('unknown')).toBe(false)
    expect(BANNER_CONFIG.isValidAudience('vip')).toBe(true)
    expect(BANNER_CONFIG.isValidAudience('weird')).toBe(false)
  })

  it('validates colors and urls', () => {
    expect(BANNER_CONFIG.isValidColor('#ffffff')).toBe(true)
    expect(BANNER_CONFIG.isValidColor('#000')).toBe(false)
    expect(BANNER_CONFIG.isValidColor('red')).toBe(false)
    expect(BANNER_CONFIG.isValidUrl('https://x.com')).toBe(true)
    expect(BANNER_CONFIG.isValidUrl('http://x.com')).toBe(true)
    expect(BANNER_CONFIG.isValidUrl('/x')).toBe(true)
    expect(BANNER_CONFIG.isValidUrl('x.com')).toBe(false)
  })

  it('exposes limits and defaults', () => {
    expect(BANNER_CONFIG.maxNameLength).toBeGreaterThan(0)
    expect(BANNER_CONFIG.maxTitleLength).toBeGreaterThan(0)
    expect(BANNER_CONFIG.defaultPriority).toBe(100)
    expect(BANNER_CONFIG.defaultPrimaryColor).toMatch(/^#/)
  })
})
