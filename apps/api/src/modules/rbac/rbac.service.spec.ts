import { describe, it, expect } from 'vitest'
import { RbacService } from './rbac.service'
import { PERMISSIONS } from './permissions'

describe('RbacService', () => {
  const rbac = new RbacService()

  describe('hasPermission', () => {
    it('returns true for super_admin wildcard match', () => {
      const perms = rbac.expandPermissions(['super_admin'])
      expect(rbac.hasPermission(perms, 'orders:read')).toBe(true)
      expect(rbac.hasPermission(perms, 'anything:write')).toBe(true)
    })

    it('returns true when the exact permission is granted', () => {
      const perms = rbac.expandPermissions(['manager'])
      expect(rbac.hasPermission(perms, PERMISSIONS.ORDER_READ)).toBe(true)
    })

    it('returns true for resource wildcard', () => {
      const perms = rbac.expandPermissions(['super_admin'])
      expect(rbac.hasPermission(perms, 'orders:read')).toBe(true)
      expect(rbac.hasPermission(perms, 'orders:write')).toBe(true)
    })

    it('returns false when permission is not granted', () => {
      const perms = rbac.expandPermissions(['customer'])
      expect(rbac.hasPermission(perms, 'admin:impersonate')).toBe(false)
      expect(rbac.hasPermission(perms, PERMISSIONS.ORDER_WRITE)).toBe(false)
    })

    it('returns true for customer _own resources', () => {
      const perms = rbac.expandPermissions(['customer'])
      expect(rbac.hasPermission(perms, PERMISSIONS.CART_READ_OWN)).toBe(true)
      expect(rbac.hasPermission(perms, PERMISSIONS.ORDER_READ_OWN)).toBe(true)
      expect(rbac.hasPermission(perms, PERMISSIONS.WISHLIST_WRITE_OWN)).toBe(true)
    })

    it('returns false when no permissions are granted', () => {
      expect(rbac.hasPermission([], 'order:read')).toBe(false)
    })
  })

  describe('expandPermissions', () => {
    it('expands super_admin to wildcard', () => {
      const perms = rbac.expandPermissions(['super_admin'])
      expect(perms).toContain('*:*')
      expect(perms.length).toBeGreaterThan(0)
    })

    it('expands admin permissions to a wide set', () => {
      const perms = rbac.expandPermissions(['admin'])
      expect(perms).toContain(PERMISSIONS.PRODUCT_READ ?? PERMISSIONS.CATALOG_READ)
      expect(perms).toContain(PERMISSIONS.ORDER_READ)
      expect(perms).not.toContain('*:*')
    })

    it('expands customer permissions to _own resources only', () => {
      const perms = rbac.expandPermissions(['customer'])
      expect(perms).toContain(PERMISSIONS.CART_READ_OWN)
      expect(perms).toContain(PERMISSIONS.ORDER_READ_OWN)
      expect(perms).toContain(PERMISSIONS.REVIEW_WRITE_OWN)
      expect(perms).not.toContain('admin:impersonate')
      expect(perms).not.toContain(PERMISSIONS.CATALOG_WRITE)
    })

    it('combines permissions from multiple roles', () => {
      const perms = rbac.expandPermissions(['manager', 'staff'])
      expect(perms.length).toBeGreaterThan(rbac.expandPermissions(['staff']).length)
    })

    it('returns an empty list for an unknown role', () => {
      const perms = rbac.expandPermissions(['unknown' as never])
      expect(perms).toEqual([])
    })
  })

  describe('hasAnyPermission and hasAllPermissions', () => {
    it('hasAnyPermission returns true if any required permission is held', () => {
      const perms = rbac.expandPermissions(['staff'])
      expect(rbac.hasAnyPermission(perms, [PERMISSIONS.ORDER_READ, PERMISSIONS.ORDER_WRITE])).toBe(true)
    })

    it('hasAllPermissions returns false if any required permission is missing', () => {
      const perms = rbac.expandPermissions(['staff'])
      expect(rbac.hasAllPermissions(perms, [PERMISSIONS.ORDER_READ, PERMISSIONS.ORDER_WRITE])).toBe(false)
    })
  })

  describe('hasRole', () => {
    it('returns true when user has required role', () => {
      expect(rbac.hasRole(['admin', 'staff'], 'staff')).toBe(true)
    })

    it('returns true when user has any of the required roles', () => {
      expect(rbac.hasRole(['customer'], ['admin', 'customer'])).toBe(true)
    })

    it('returns false when user lacks all required roles', () => {
      expect(rbac.hasRole(['customer'], ['admin', 'staff'])).toBe(false)
    })
  })
})
