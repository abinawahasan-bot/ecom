export type AdminRole = 'super_admin' | 'admin' | 'manager' | 'staff' | 'viewer'

export type AdminPermission =
  | 'analytics.view'
  | 'orders.view' | 'orders.edit' | 'orders.refund' | 'orders.cancel'
  | 'products.view' | 'products.edit' | 'products.create' | 'products.delete' | 'products.publish'
  | 'customers.view' | 'customers.edit' | 'customers.create' | 'customers.delete'
  | 'inventory.view' | 'inventory.edit' | 'inventory.transfer' | 'inventory.adjust'
  | 'reports.view' | 'reports.export' | 'reports.schedule'
  | 'finance.view' | 'finance.edit' | 'finance.refund' | 'finance.payout'
  | 'admin.tasks' | 'admin.approvals' | 'admin.audit' | 'admin.users'

export type AdminModule = 'analytics' | 'orders' | 'products' | 'customers' | 'inventory' | 'reports' | 'finance'

export type AdminTaskStatus = 'open' | 'in_progress' | 'blocked' | 'done' | 'cancelled'
export type AdminTaskPriority = 'low' | 'normal' | 'high' | 'urgent'
export type AdminApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type AdminNotificationSeverity = 'info' | 'success' | 'warning' | 'danger'
export type AdminAuditAction = 'create' | 'update' | 'delete' | 'view' | 'export' | 'approve' | 'reject' | 'refund' | 'cancel' | 'publish' | 'unpublish' | 'archive' | 'login' | 'logout' | 'assign'
export type AdminWidgetSize = 'sm' | 'md' | 'lg' | 'xl'
export type AdminSavedViewScope = 'analytics' | 'orders' | 'products' | 'customers' | 'inventory' | 'reports' | 'finance'

export interface AdminUser {
  id: string
  email: string
  fullName: string
  role: AdminRole
  permissions: AdminPermission[]
  active: boolean
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface AdminNotification {
  id: string
  severity: AdminNotificationSeverity
  title: string
  body: string
  module: AdminModule | 'admin'
  audience: AdminRole[]
  read: boolean
  actionUrl?: string
  createdAt: string
  readAt?: string
}

export interface AdminTask {
  id: string
  title: string
  description: string
  module: AdminModule
  status: AdminTaskStatus
  priority: AdminTaskPriority
  assigneeId?: string
  assigneeName?: string
  reporterId: string
  reporterName: string
  dueAt?: string
  relatedEntityId?: string
  relatedEntityLabel?: string
  tags: string[]
  createdAt: string
  updatedAt: string
  completedAt?: string
}

export interface AdminApproval {
  id: string
  module: AdminModule
  action: AdminAuditAction
  status: AdminApprovalStatus
  requesterId: string
  requesterName: string
  approverId?: string
  approverName?: string
  entityId: string
  entityLabel: string
  payload: Record<string, string | number | boolean | null>
  reason?: string
  decidedAt?: string
  createdAt: string
  updatedAt: string
}

export interface AdminSavedView {
  id: string
  name: string
  scope: AdminSavedViewScope
  ownerId: string
  ownerName: string
  filters: Record<string, string | number | boolean | string[]>
  isShared: boolean
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminAuditEntry {
  id: string
  actorId: string
  actorName: string
  actorRole: AdminRole
  module: AdminModule | 'admin'
  action: AdminAuditAction
  entityId?: string
  entityLabel?: string
  summary: string
  ipAddress?: string
  userAgent?: string
  occurredAt: string
}

export interface AdminWidget {
  id: string
  scope: AdminSavedViewScope
  title: string
  metric: string
  size: AdminWidgetSize
  order: number
  visible: boolean
}

export interface AdminStore {
  users: Map<string, AdminUser>
  notifications: Map<string, AdminNotification>
  tasks: Map<string, AdminTask>
  approvals: Map<string, AdminApproval>
  savedViews: Map<string, AdminSavedView>
  auditLog: AdminAuditEntry[]
  widgets: Map<string, AdminWidget>
  userSequence: number
  taskSequence: number
  approvalSequence: number
  viewSequence: number
  widgetSequence: number
  notificationSequence: number
}

export const DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: [
    'analytics.view',
    'orders.view', 'orders.edit', 'orders.refund', 'orders.cancel',
    'products.view', 'products.edit', 'products.create', 'products.delete', 'products.publish',
    'customers.view', 'customers.edit', 'customers.create', 'customers.delete',
    'inventory.view', 'inventory.edit', 'inventory.transfer', 'inventory.adjust',
    'reports.view', 'reports.export', 'reports.schedule',
    'finance.view', 'finance.edit', 'finance.refund', 'finance.payout',
    'admin.tasks', 'admin.approvals', 'admin.audit', 'admin.users',
  ],
  admin: [
    'analytics.view',
    'orders.view', 'orders.edit', 'orders.refund', 'orders.cancel',
    'products.view', 'products.edit', 'products.create', 'products.publish',
    'customers.view', 'customers.edit', 'customers.create',
    'inventory.view', 'inventory.edit', 'inventory.transfer', 'inventory.adjust',
    'reports.view', 'reports.export', 'reports.schedule',
    'finance.view', 'finance.edit', 'finance.refund',
    'admin.tasks', 'admin.approvals', 'admin.audit',
  ],
  manager: [
    'analytics.view',
    'orders.view', 'orders.edit', 'orders.refund',
    'products.view', 'products.edit',
    'customers.view', 'customers.edit',
    'inventory.view', 'inventory.edit', 'inventory.adjust',
    'reports.view', 'reports.export',
    'finance.view',
    'admin.tasks',
  ],
  staff: [
    'orders.view', 'orders.edit',
    'products.view',
    'customers.view', 'customers.edit',
    'inventory.view',
    'reports.view',
  ],
  viewer: [
    'analytics.view',
    'orders.view',
    'products.view',
    'customers.view',
    'inventory.view',
    'reports.view',
    'finance.view',
  ],
}
