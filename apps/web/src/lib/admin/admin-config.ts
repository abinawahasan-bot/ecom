import type { AdminModule, AdminPermission, AdminRole } from './admin-types'
import { DEFAULT_PERMISSIONS } from './admin-types'

export const ADMIN_CONFIG = {
  maxNotificationTitleLength: 200,
  maxNotificationBodyLength: 1000,
  maxTaskTitleLength: 200,
  maxTaskDescriptionLength: 4000,
  maxApprovalReasonLength: 1000,
  maxSavedViewNameLength: 80,
  maxWidgetTitleLength: 80,
  maxAuditSummaryLength: 500,
  maxFilterKeyLength: 60,
  maxFilterValueLength: 200,
  maxTagsPerTask: 20,
  maxWidgetsPerScope: 40,
  roles: ['super_admin', 'admin', 'manager', 'staff', 'viewer'] as AdminRole[],
  modules: ['analytics', 'orders', 'products', 'customers', 'inventory', 'reports', 'finance'] as AdminModule[],
  taskStatuses: ['open', 'in_progress', 'blocked', 'done', 'cancelled'] as const,
  taskPriorities: ['low', 'normal', 'high', 'urgent'] as const,
  approvalStatuses: ['pending', 'approved', 'rejected', 'cancelled'] as const,
  notificationSeverities: ['info', 'success', 'warning', 'danger'] as const,
  widgetSizes: ['sm', 'md', 'lg', 'xl'] as const,
  savedViewScopes: ['analytics', 'orders', 'products', 'customers', 'inventory', 'reports', 'finance'] as AdminModule[],
  auditActions: ['create', 'update', 'delete', 'view', 'export', 'approve', 'reject', 'refund', 'cancel', 'publish', 'unpublish', 'archive', 'login', 'logout', 'assign'] as const,
  defaultWidgetsByScope: { analytics: 6, orders: 5, products: 4, customers: 4, inventory: 4, reports: 3, finance: 5 } as Record<AdminModule, number>,

  isValidRole(r: string): r is AdminRole { return (ADMIN_CONFIG.roles as string[]).includes(r) },
  isValidModule(m: string): m is AdminModule { return (ADMIN_CONFIG.modules as string[]).includes(m) },
  isValidEmail(e: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) },
  isValidPermission(p: string): boolean {
    for (const role of ADMIN_CONFIG.roles) for (const perm of DEFAULT_PERMISSIONS[role]) if (perm === p) return true
    return false
  },
  defaultPermissionsFor(role: AdminRole): AdminPermission[] { return [...DEFAULT_PERMISSIONS[role]] },
  hasPermission(role: AdminRole, permission: AdminPermission, granted: AdminPermission[]): boolean {
    if (role === 'super_admin') return true
    return granted.includes(permission)
  },
}
