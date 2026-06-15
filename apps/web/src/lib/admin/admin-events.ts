import type { AdminAuditAction, AdminModule, AdminRole } from './admin-types'

export interface AdminEventLogEntry {
  id: string
  type: string
  actor: string
  module: AdminModule | 'admin'
  action: AdminAuditAction
  role: AdminRole
  entityId?: string
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export const ADMIN_EVENT_TYPES = {
  USER_CREATED: 'admin.user_created',
  USER_UPDATED: 'admin.user_updated',
  USER_DELETED: 'admin.user_deleted',
  USER_ACTIVATED: 'admin.user_activated',
  USER_DEACTIVATED: 'admin.user_deactivated',
  TASK_CREATED: 'admin.task_created',
  TASK_UPDATED: 'admin.task_updated',
  TASK_ASSIGNED: 'admin.task_assigned',
  TASK_COMPLETED: 'admin.task_completed',
  APPROVAL_REQUESTED: 'admin.approval_requested',
  APPROVAL_DECIDED: 'admin.approval_decided',
  APPROVAL_CANCELLED: 'admin.approval_cancelled',
  NOTIFICATION_DISPATCHED: 'admin.notification_dispatched',
  NOTIFICATION_READ: 'admin.notification_read',
  SAVED_VIEW_CREATED: 'admin.saved_view_created',
  SAVED_VIEW_DELETED: 'admin.saved_view_deleted',
  WIDGET_CREATED: 'admin.widget_created',
  WIDGET_TOGGLED: 'admin.widget_toggled',
  PERMISSION_GRANTED: 'admin.permission_granted',
  PERMISSION_REVOKED: 'admin.permission_revoked',
  AUDIT_LOG_VIEWED: 'admin.audit_log_viewed',
} as const

export type AdminEventType = (typeof ADMIN_EVENT_TYPES)[keyof typeof ADMIN_EVENT_TYPES]
