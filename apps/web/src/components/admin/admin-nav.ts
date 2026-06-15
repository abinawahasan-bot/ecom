import type { AdminNavItem, AdminRole } from './admin-types'

export const ADMIN_NAV: AdminNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: '🏠', allowedRoles: ['super_admin', 'admin', 'manager', 'staff'] },
  { id: 'analytics', label: 'Analytics', href: '/admin/analytics', icon: '📊', allowedRoles: ['super_admin', 'admin', 'manager'] },
  { id: 'orders', label: 'Orders', href: '/admin/orders', icon: '🛒', allowedRoles: ['super_admin', 'admin', 'manager', 'staff'] },
  { id: 'products', label: 'Products', href: '/admin/products', icon: '📦', allowedRoles: ['super_admin', 'admin', 'manager', 'staff'] },
  { id: 'customers', label: 'Customers', href: '/admin/customers', icon: '👥', allowedRoles: ['super_admin', 'admin', 'manager'] },
  { id: 'inventory', label: 'Inventory', href: '/admin/inventory', icon: '🏭', allowedRoles: ['super_admin', 'admin', 'manager', 'staff'] },
  { id: 'reports', label: 'Reports', href: '/admin/reports', icon: '📈', allowedRoles: ['super_admin', 'admin', 'manager'] },
  { id: 'finance', label: 'Finance', href: '/admin/finance', icon: '💰', allowedRoles: ['super_admin', 'admin'] },
  { id: 'content', label: 'Content', href: '/admin/content', icon: '📝', allowedRoles: ['super_admin', 'admin', 'manager'] },
  { id: 'marketing', label: 'Marketing', href: '/admin/marketing', icon: '📣', allowedRoles: ['super_admin', 'admin', 'manager'] },
  { id: 'settings', label: 'Settings', href: '/admin/settings', icon: '⚙️', allowedRoles: ['super_admin', 'admin'] },
]

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
  customer: 'Customer',
}

export function filterNavForRole(role: AdminRole): AdminNavItem[] {
  return ADMIN_NAV.filter((n) => n.allowedRoles.includes(role))
}

export function isRoleAllowed(role: AdminRole, allowed: AdminRole[]): boolean {
  return allowed.includes(role)
}
