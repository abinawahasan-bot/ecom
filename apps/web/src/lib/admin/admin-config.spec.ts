import { describe, expect, it } from 'vitest'
import { ADMIN_CONFIG } from './admin-config'
import { DEFAULT_PERMISSIONS } from './admin-types'

describe('ADMIN_CONFIG', () => {
  it('exposes enums and constants', () => {
    expect(ADMIN_CONFIG.roles.length).toBe(5)
    expect(ADMIN_CONFIG.modules.length).toBe(7)
    expect(ADMIN_CONFIG.taskStatuses.length).toBe(5)
    expect(ADMIN_CONFIG.taskPriorities.length).toBe(4)
    expect(ADMIN_CONFIG.approvalStatuses.length).toBe(4)
    expect(ADMIN_CONFIG.notificationSeverities.length).toBe(4)
    expect(ADMIN_CONFIG.widgetSizes.length).toBe(4)
  })

  it('validators', () => {
    expect(ADMIN_CONFIG.isValidRole('admin')).toBe(true)
    expect(ADMIN_CONFIG.isValidRole('xx')).toBe(false)
    expect(ADMIN_CONFIG.isValidModule('orders')).toBe(true)
    expect(ADMIN_CONFIG.isValidModule('xx')).toBe(false)
    expect(ADMIN_CONFIG.isValidEmail('a@b.co')).toBe(true)
    expect(ADMIN_CONFIG.isValidEmail('bad')).toBe(false)
  })

  it('default permissions per role', () => {
    expect(ADMIN_CONFIG.defaultPermissionsFor('super_admin').length).toBeGreaterThan(20)
    expect(ADMIN_CONFIG.defaultPermissionsFor('viewer').length).toBe(7)
    expect(ADMIN_CONFIG.defaultPermissionsFor('manager').length).toBeGreaterThan(5)
  })

  it('hasPermission: super_admin always allowed', () => {
    expect(ADMIN_CONFIG.hasPermission('super_admin', 'orders.refund', [])).toBe(true)
  })

  it('hasPermission: respects granted list', () => {
    expect(ADMIN_CONFIG.hasPermission('staff', 'orders.edit', ['orders.edit'])).toBe(true)
    expect(ADMIN_CONFIG.hasPermission('staff', 'orders.refund', ['orders.edit'])).toBe(false)
  })

  it('default widgets counts cover all modules', () => {
    for (const m of ADMIN_CONFIG.modules) expect(ADMIN_CONFIG.defaultWidgetsByScope[m]).toBeGreaterThan(0)
  })

  it('DEFAULT_PERMISSIONS contains all 5 roles', () => {
    expect(Object.keys(DEFAULT_PERMISSIONS).sort()).toEqual(['admin', 'manager', 'staff', 'super_admin', 'viewer'])
  })
})
