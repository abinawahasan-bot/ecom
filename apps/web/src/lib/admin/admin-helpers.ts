import { ADMIN_CONFIG } from './admin-config'
import type { AdminModule, AdminNotificationSeverity, AdminRole, AdminSavedViewScope, AdminTaskPriority, AdminTaskStatus, AdminWidgetSize } from './admin-types'

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }
export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string { return `${prefix}-${sequence.toString().padStart(width, '0')}` }
export function generateRandomToken(length: number = 8): string { let out = ''; for (let i = 0; i < length; i += 1) out += ALPHANUM[Math.floor(Math.random() * ALPHANUM.length)]; return out }

export function isValidRole(r: string): r is AdminRole { return ADMIN_CONFIG.isValidRole(r) }
export function isValidModule(m: string): m is AdminModule { return ADMIN_CONFIG.isValidModule(m) }
export function isValidEmail(e: string): boolean { return ADMIN_CONFIG.isValidEmail(e) }

export function isValidTaskStatus(s: string): s is AdminTaskStatus { return (ADMIN_CONFIG.taskStatuses as readonly string[]).includes(s) }
export function isValidTaskPriority(p: string): p is AdminTaskPriority { return (ADMIN_CONFIG.taskPriorities as readonly string[]).includes(p) }
export function isValidApprovalStatus(s: string): boolean { return (ADMIN_CONFIG.approvalStatuses as readonly string[]).includes(s) }
export function isValidNotificationSeverity(s: string): s is AdminNotificationSeverity { return (ADMIN_CONFIG.notificationSeverities as readonly string[]).includes(s) }
export function isValidWidgetSize(s: string): s is AdminWidgetSize { return (ADMIN_CONFIG.widgetSizes as readonly string[]).includes(s) }
export function isValidSavedViewScope(s: string): s is AdminSavedViewScope { return ADMIN_CONFIG.isValidModule(s) }

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}
export function formatRelative(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const diffMs = Date.now() - d.getTime()
  const abs = Math.abs(diffMs)
  const minute = 60_000, hour = 3_600_000, day = 86_400_000
  if (abs < minute) return 'just now'
  if (abs < hour) return `${Math.floor(abs / minute)}m ago`
  if (abs < day) return `${Math.floor(abs / hour)}h ago`
  if (abs < 7 * day) return `${Math.floor(abs / day)}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
export function truncate(text: string, max: number): string { if (text.length <= max) return text; return `${text.slice(0, max - 1)}…` }
export function wordCount(text: string): number { if (text.trim().length === 0) return 0; return text.trim().split(/\s+/).length }

export function formatRole(r: AdminRole): string { return { super_admin: 'Super Admin', admin: 'Admin', manager: 'Manager', staff: 'Staff', viewer: 'Viewer' }[r] }
export function formatModule(m: AdminModule): string { return m.charAt(0).toUpperCase() + m.slice(1) }
export function formatTaskStatus(s: AdminTaskStatus): string { return { open: 'Open', in_progress: 'In progress', blocked: 'Blocked', done: 'Done', cancelled: 'Cancelled' }[s] }
export function formatTaskPriority(p: AdminTaskPriority): string { return { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' }[p] }
export function formatNotificationSeverity(s: AdminNotificationSeverity): string { return s.charAt(0).toUpperCase() + s.slice(1) }

export function taskStatusTone(s: AdminTaskStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'done' ? 'success' : s === 'in_progress' ? 'info' : s === 'blocked' ? 'danger' : s === 'cancelled' ? 'neutral' : 'warning'
}
export function taskPriorityTone(p: AdminTaskPriority): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return p === 'urgent' ? 'danger' : p === 'high' ? 'warning' : p === 'normal' ? 'info' : 'neutral'
}
export function notificationSeverityTone(s: AdminNotificationSeverity): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'danger' ? 'danger' : s === 'warning' ? 'warning' : s === 'success' ? 'success' : 'info'
}

export function isOverdue(dueAt: string | undefined, status: AdminTaskStatus): boolean {
  if (status === 'done' || status === 'cancelled' || !dueAt) return false
  return new Date(dueAt).getTime() < Date.now()
}
