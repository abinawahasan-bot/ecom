import { describe, expect, it } from 'vitest'
import { ADMIN_NAV, ROLE_LABELS, filterNavForRole, isRoleAllowed } from './admin-nav'

describe('admin nav', () => {
  it('has items', () => { expect(ADMIN_NAV.length).toBeGreaterThan(0) })
  it('all items have required fields', () => {
    for (const item of ADMIN_NAV) {
      expect(item.id).toBeTruthy()
      expect(item.label).toBeTruthy()
      expect(item.href).toBeTruthy()
      expect(item.icon).toBeTruthy()
      expect(item.allowedRoles.length).toBeGreaterThan(0)
    }
  })
  it('role labels', () => {
    expect(ROLE_LABELS.super_admin).toBe('Super Admin')
    expect(ROLE_LABELS.customer).toBe('Customer')
  })
  it('filterNavForRole super_admin sees all', () => {
    const items = filterNavForRole('super_admin')
    expect(items.length).toBe(ADMIN_NAV.length)
  })
  it('filterNavForRole customer sees none', () => {
    const items = filterNavForRole('customer')
    expect(items.length).toBe(0)
  })
  it('filterNavForRole manager', () => {
    const items = filterNavForRole('manager')
    expect(items.length).toBeGreaterThan(0)
    expect(items.find((i) => i.id === 'settings')).toBeUndefined()
  })
  it('filterNavForRole staff', () => {
    const items = filterNavForRole('staff')
    expect(items.find((i) => i.id === 'finance')).toBeUndefined()
  })
  it('isRoleAllowed', () => {
    expect(isRoleAllowed('admin', ['admin'])).toBe(true)
    expect(isRoleAllowed('admin', ['super_admin'])).toBe(false)
  })
})
