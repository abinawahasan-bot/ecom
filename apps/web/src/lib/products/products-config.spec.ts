import { describe, expect, it } from 'vitest'
import { PRODUCTS_CONFIG } from './products-config'

describe('PRODUCTS_CONFIG', () => {
  it('exposes enums', () => {
    expect(PRODUCTS_CONFIG.statuses.length).toBe(5)
    expect(PRODUCTS_CONFIG.visibilities.length).toBe(4)
    expect(PRODUCTS_CONFIG.types.length).toBe(5)
  })
  it('validators', () => {
    expect(PRODUCTS_CONFIG.isValidStatus('active')).toBe(true)
    expect(PRODUCTS_CONFIG.isValidStatus('xx')).toBe(false)
    expect(PRODUCTS_CONFIG.isValidVisibility('visible')).toBe(true)
    expect(PRODUCTS_CONFIG.isValidVisibility('xx')).toBe(false)
    expect(PRODUCTS_CONFIG.isValidType('physical')).toBe(true)
    expect(PRODUCTS_CONFIG.isValidType('xx')).toBe(false)
  })
  it('transitions', () => {
    expect(PRODUCTS_CONFIG.allowedStatusTransitions['draft']).toContain('active')
    expect(PRODUCTS_CONFIG.allowedStatusTransitions['active']).toContain('out_of_stock')
    expect(PRODUCTS_CONFIG.allowedStatusTransitions['discontinued'].length).toBe(0)
  })
})
