import { ADMIN_CONFIG } from './admin-config'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from './admin-errors'
import { isValidEmail, isValidModule, isValidNotificationSeverity, isValidRole, isValidTaskPriority, isValidTaskStatus, isValidWidgetSize, nowIso } from './admin-helpers'
import {
  appendAdminAudit,
  getAdminUserById,
  getApprovalById,
  getNotificationById,
  getSavedViewById,
  getTaskById,
  getWidgetById,
  listApprovalsByModule,
  listPendingApprovals,
  listTasksByModule,
  listTasksByStatus,
  listUnreadNotifications,
  listVisibleWidgetsByScope,
  nextAdminApprovalSequence,
  nextAdminNotificationSequence,
  nextAdminTaskSequence,
  nextAdminUserSequence,
  nextAdminViewSequence,
  nextAdminWidgetSequence,
} from './admin-store'
import type {
  AdminApproval, AdminAuditEntry, AdminAuditAction, AdminModule, AdminNotification, AdminNotificationSeverity, AdminRole, AdminSavedView, AdminStore, AdminTask, AdminTaskPriority, AdminTaskStatus, AdminUser, AdminWidget, AdminWidgetSize,
} from './admin-types'

const allowedTaskTransitions: Record<string, string[]> = {
  open: ['in_progress', 'blocked', 'done', 'cancelled'],
  in_progress: ['open', 'blocked', 'done', 'cancelled'],
  blocked: ['open', 'in_progress', 'cancelled'],
  done: ['open'],
  cancelled: ['open'],
}

const allowedApprovalTransitions: Record<string, string[]> = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: [],
  rejected: ['pending'],
  cancelled: ['pending'],
}

void (0 as never)

export function createAdminUser(store: AdminStore, input: { email: string; fullName: string; role: AdminRole; permissions?: string[] }): AdminUser {
  if (!input.email || !isValidEmail(input.email)) throw new ValidationError('Valid email required', 'email')
  if (!input.fullName || input.fullName.trim().length === 0) throw new ValidationError('Full name required', 'fullName')
  if (!isValidRole(input.role)) throw new ValidationError('Invalid role', 'role')
  for (const u of store.users.values()) {
    if (u.email.toLowerCase() === input.email.toLowerCase()) throw new ConflictError(`Email '${input.email}' already exists`, 'email')
  }
  const perms = input.permissions ?? ADMIN_CONFIG.defaultPermissionsFor(input.role)
  const seq = nextAdminUserSequence(store)
  const u: AdminUser = {
    id: `usr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    email: input.email.toLowerCase(),
    fullName: input.fullName,
    role: input.role,
    permissions: perms as AdminUser['permissions'],
    active: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.users.set(u.id, u)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: u.id, actorName: u.fullName, actorRole: u.role, module: 'admin', action: 'create', entityId: u.id, entityLabel: u.email, summary: `Created user ${u.email}`, occurredAt: nowIso() })
  return u
}

export function updateAdminUser(store: AdminStore, id: string, input: Partial<{ fullName: string; role: AdminRole; permissions: string[]; active: boolean }>): AdminUser {
  const existing = getAdminUserById(store, id)
  if (!existing) throw new NotFoundError('AdminUser', id)
  if (input.role !== undefined && !isValidRole(input.role)) throw new ValidationError('Invalid role', 'role')
  const updated: AdminUser = {
    ...existing,
    ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
    ...(input.role !== undefined ? { role: input.role } : {}),
    ...(input.permissions !== undefined ? { permissions: input.permissions as AdminUser['permissions'] } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    updatedAt: nowIso(),
  }
  store.users.set(id, updated)
  appendAdminAudit(store, { id: `aud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, actorId: updated.id, actorName: updated.fullName, actorRole: updated.role, module: 'admin', action: 'update', entityId: id, entityLabel: updated.email, summary: `Updated user ${updated.email}`, occurredAt: nowIso() })
  return updated
}

export function deleteAdminUser(store: AdminStore, id: string): void {
  const existing = getAdminUserById(store, id)
  if (!existing) throw new NotFoundError('AdminUser', id)
  store.users.delete(id)
  appendAdminAudit(store, { id: `aud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, actorId: id, actorName: existing.fullName, actorRole: existing.role, module: 'admin', action: 'delete', entityId: id, entityLabel: existing.email, summary: `Deleted user ${existing.email}`, occurredAt: nowIso() })
}

export function listAdminUsersWithPermission(store: AdminStore, permission: string): AdminUser[] {
  return Array.from(store.users.values()).filter((u) => u.active && (u.role === 'super_admin' || u.permissions.includes(permission as never)))
}

export function assertCanAct(store: AdminStore, userId: string, permission: string): AdminUser {
  const u = getAdminUserById(store, userId)
  if (!u) throw new NotFoundError('AdminUser', userId)
  if (!u.active) throw new ForbiddenError('User is inactive')
  if (!ADMIN_CONFIG.hasPermission(u.role, permission as never, u.permissions)) throw new ForbiddenError(`User lacks permission: ${permission}`)
  return u
}

export function createAdminTask(store: AdminStore, input: { title: string; description: string; module: AdminModule; status?: AdminTaskStatus; priority?: AdminTaskPriority; reporterId: string; reporterName: string; assigneeId?: string; assigneeName?: string; dueAt?: string; relatedEntityId?: string; relatedEntityLabel?: string; tags?: string[] }): AdminTask {
  if (!input.title || input.title.trim().length === 0) throw new ValidationError('Title required', 'title')
  if (input.title.length > ADMIN_CONFIG.maxTaskTitleLength) throw new ValidationError('Title too long', 'title')
  if (!input.description) throw new ValidationError('Description required', 'description')
  if (input.description.length > ADMIN_CONFIG.maxTaskDescriptionLength) throw new ValidationError('Description too long', 'description')
  if (!isValidModule(input.module)) throw new ValidationError('Invalid module', 'module')
  const status = input.status ?? 'open'
  if (!isValidTaskStatus(status)) throw new ValidationError('Invalid status', 'status')
  const priority = input.priority ?? 'normal'
  if (!isValidTaskPriority(priority)) throw new ValidationError('Invalid priority', 'priority')
  if (!getAdminUserById(store, input.reporterId)) throw new NotFoundError('AdminUser', input.reporterId)
  if (input.assigneeId !== undefined && !getAdminUserById(store, input.assigneeId)) throw new NotFoundError('AdminUser', input.assigneeId)
  if (input.assigneeId === undefined && input.assigneeName === undefined) throw new ValidationError('Assignee id or name required', 'assigneeId')
  const tags = input.tags ?? []
  if (tags.length > ADMIN_CONFIG.maxTagsPerTask) throw new ValidationError('Too many tags', 'tags')
  if (input.dueAt !== undefined && new Date(input.dueAt).getTime() <= Date.now()) throw new ValidationError('Due date must be in the future', 'dueAt')
  const seq = nextAdminTaskSequence(store)
  const t: AdminTask = {
    id: `tsk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    title: input.title,
    description: input.description,
    module: input.module,
    status,
    priority,
    reporterId: input.reporterId,
    reporterName: input.reporterName,
    ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
    ...(input.assigneeName !== undefined ? { assigneeName: input.assigneeName } : {}),
    ...(input.dueAt !== undefined ? { dueAt: input.dueAt } : {}),
    ...(input.relatedEntityId !== undefined ? { relatedEntityId: input.relatedEntityId } : {}),
    ...(input.relatedEntityLabel !== undefined ? { relatedEntityLabel: input.relatedEntityLabel } : {}),
    tags,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.tasks.set(t.id, t)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: t.reporterId, actorName: t.reporterName, actorRole: 'manager', module: t.module, action: 'create', entityId: t.id, entityLabel: t.title, summary: `Created task: ${t.title}`, occurredAt: nowIso() })
  return t
}

export function updateAdminTask(store: AdminStore, id: string, input: Partial<{ title: string; description: string; status: AdminTaskStatus; priority: AdminTaskPriority; assigneeId: string; assigneeName: string; dueAt: string; tags: string[] }>): AdminTask {
  const existing = getTaskById(store, id)
  if (!existing) throw new NotFoundError('AdminTask', id)
  if (input.status !== undefined && !allowedTaskTransitions[existing.status]?.includes(input.status)) throw new ConflictError(`Cannot transition from ${existing.status} to ${input.status}`, 'status')
  if (input.assigneeId !== undefined && !getAdminUserById(store, input.assigneeId)) throw new NotFoundError('AdminUser', input.assigneeId)
  const updated: AdminTask = {
    ...existing,
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
    ...(input.assigneeName !== undefined ? { assigneeName: input.assigneeName } : {}),
    ...(input.dueAt !== undefined ? { dueAt: input.dueAt } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    updatedAt: nowIso(),
    ...(input.status === 'done' ? { completedAt: nowIso() } : {}),
  }
  store.tasks.set(id, updated)
  appendAdminAudit(store, { id: `aud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, actorId: updated.assigneeId ?? updated.reporterId, actorName: updated.assigneeName ?? updated.reporterName, actorRole: 'manager', module: updated.module, action: 'update', entityId: id, entityLabel: updated.title, summary: `Updated task: ${updated.title}`, occurredAt: nowIso() })
  return updated
}

export function deleteAdminTask(store: AdminStore, id: string): void {
  const existing = getTaskById(store, id)
  if (!existing) throw new NotFoundError('AdminTask', id)
  store.tasks.delete(id)
}

export function createAdminApproval(store: AdminStore, input: { module: AdminModule; action: AdminAuditAction; requesterId: string; requesterName: string; entityId: string; entityLabel: string; payload?: Record<string, string | number | boolean | null>; reason?: string }): AdminApproval {
  if (!isValidModule(input.module)) throw new ValidationError('Invalid module', 'module')
  if (!input.entityId) throw new ValidationError('Entity id required', 'entityId')
  if (!getAdminUserById(store, input.requesterId)) throw new NotFoundError('AdminUser', input.requesterId)
  if (input.reason !== undefined && input.reason.length > ADMIN_CONFIG.maxApprovalReasonLength) throw new ValidationError('Reason too long', 'reason')
  const seq = nextAdminApprovalSequence(store)
  const a: AdminApproval = {
    id: `apr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    module: input.module,
    action: input.action,
    status: 'pending',
    requesterId: input.requesterId,
    requesterName: input.requesterName,
    entityId: input.entityId,
    entityLabel: input.entityLabel,
    payload: input.payload ?? {},
    ...(input.reason !== undefined ? { reason: input.reason } : {}),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.approvals.set(a.id, a)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: a.requesterId, actorName: a.requesterName, actorRole: 'manager', module: a.module, action: 'create', entityId: a.id, entityLabel: a.entityLabel, summary: `Requested approval for ${a.entityLabel}`, occurredAt: nowIso() })
  return a
}

export function decideAdminApproval(store: AdminStore, id: string, approverId: string, approverName: string, decision: 'approved' | 'rejected', reason?: string): AdminApproval {
  const existing = getApprovalById(store, id)
  if (!existing) throw new NotFoundError('AdminApproval', id)
  if (!getAdminUserById(store, approverId)) throw new NotFoundError('AdminUser', approverId)
  if (!allowedApprovalTransitions[existing.status]?.includes(decision)) throw new ConflictError(`Cannot decide from ${existing.status}`, 'status')
  const updated: AdminApproval = {
    ...existing,
    status: decision,
    approverId,
    approverName,
    ...(reason !== undefined ? { reason } : {}),
    decidedAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.approvals.set(id, updated)
  appendAdminAudit(store, { id: `aud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, actorId: approverId, actorName: approverName, actorRole: 'admin', module: existing.module, action: decision === 'approved' ? 'approve' : 'reject', entityId: existing.entityId, entityLabel: existing.entityLabel, summary: `${decision} approval for ${existing.entityLabel}`, occurredAt: nowIso() })
  return updated
}

export function cancelAdminApproval(store: AdminStore, id: string): AdminApproval {
  const existing = getApprovalById(store, id)
  if (!existing) throw new NotFoundError('AdminApproval', id)
  if (!allowedApprovalTransitions[existing.status]?.includes('cancelled')) throw new ConflictError(`Cannot cancel from ${existing.status}`, 'status')
  const updated: AdminApproval = { ...existing, status: 'cancelled', updatedAt: nowIso(), decidedAt: nowIso() }
  store.approvals.set(id, updated)
  return updated
}

export function createAdminNotification(store: AdminStore, input: { severity: AdminNotificationSeverity; title: string; body: string; module: AdminModule | 'admin'; audience: AdminRole[]; actionUrl?: string }): AdminNotification {
  if (!input.title) throw new ValidationError('Title required', 'title')
  if (input.title.length > ADMIN_CONFIG.maxNotificationTitleLength) throw new ValidationError('Title too long', 'title')
  if (!input.body) throw new ValidationError('Body required', 'body')
  if (input.body.length > ADMIN_CONFIG.maxNotificationBodyLength) throw new ValidationError('Body too long', 'body')
  if (!isValidNotificationSeverity(input.severity)) throw new ValidationError('Invalid severity', 'severity')
  if (input.audience.length === 0) throw new ValidationError('At least one audience role required', 'audience')
  for (const a of input.audience) if (!isValidRole(a)) throw new ValidationError(`Invalid role: ${a}`, 'audience')
  const seq = nextAdminNotificationSequence(store)
  const n: AdminNotification = {
    id: `ntf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    severity: input.severity,
    title: input.title,
    body: input.body,
    module: input.module,
    audience: input.audience,
    read: false,
    ...(input.actionUrl !== undefined ? { actionUrl: input.actionUrl } : {}),
    createdAt: nowIso(),
  }
  store.notifications.set(n.id, n)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: 'system', actorName: 'System', actorRole: 'admin', module: input.module, action: 'create', entityId: n.id, entityLabel: n.title, summary: `Notification: ${n.title}`, occurredAt: nowIso() })
  return n
}

export function markNotificationRead(store: AdminStore, id: string): AdminNotification {
  const n = getNotificationById(store, id)
  if (!n) throw new NotFoundError('AdminNotification', id)
  if (n.read) return n
  const updated: AdminNotification = { ...n, read: true, readAt: nowIso() }
  store.notifications.set(id, updated)
  return updated
}

export function createAdminSavedView(store: AdminStore, input: { name: string; scope: AdminModule; ownerId: string; ownerName: string; filters: Record<string, string | number | boolean | string[]>; isShared?: boolean; isDefault?: boolean }): AdminSavedView {
  if (!input.name) throw new ValidationError('Name required', 'name')
  if (input.name.length > ADMIN_CONFIG.maxSavedViewNameLength) throw new ValidationError('Name too long', 'name')
  if (!isValidModule(input.scope)) throw new ValidationError('Invalid scope', 'scope')
  if (!getAdminUserById(store, input.ownerId)) throw new NotFoundError('AdminUser', input.ownerId)
  for (const k of Object.keys(input.filters)) {
    if (k.length > ADMIN_CONFIG.maxFilterKeyLength) throw new ValidationError(`Filter key too long: ${k}`, 'filters')
  }
  const seq = nextAdminViewSequence(store)
  const v: AdminSavedView = {
    id: `svw_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    name: input.name,
    scope: input.scope,
    ownerId: input.ownerId,
    ownerName: input.ownerName,
    filters: input.filters,
    isShared: input.isShared ?? false,
    isDefault: input.isDefault ?? false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.savedViews.set(v.id, v)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: v.ownerId, actorName: v.ownerName, actorRole: 'staff', module: v.scope, action: 'create', entityId: v.id, entityLabel: v.name, summary: `Saved view: ${v.name}`, occurredAt: nowIso() })
  return v
}

export function deleteAdminSavedView(store: AdminStore, id: string): void {
  const existing = getSavedViewById(store, id)
  if (!existing) throw new NotFoundError('AdminSavedView', id)
  store.savedViews.delete(id)
}

export function createAdminWidget(store: AdminStore, input: { scope: AdminModule; title: string; metric: string; size: AdminWidgetSize; order?: number; visible?: boolean }): AdminWidget {
  if (!isValidModule(input.scope)) throw new ValidationError('Invalid scope', 'scope')
  if (!input.title) throw new ValidationError('Title required', 'title')
  if (input.title.length > ADMIN_CONFIG.maxWidgetTitleLength) throw new ValidationError('Title too long', 'title')
  if (!isValidWidgetSize(input.size)) throw new ValidationError('Invalid size', 'size')
  const existing = listVisibleWidgetsByScope(store, input.scope)
  if (existing.length >= ADMIN_CONFIG.maxWidgetsPerScope) throw new ConflictError(`Too many widgets for ${input.scope}`, 'scope')
  const seq = nextAdminWidgetSequence(store)
  const w: AdminWidget = {
    id: `wdg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    scope: input.scope,
    title: input.title,
    metric: input.metric,
    size: input.size,
    order: input.order ?? existing.length,
    visible: input.visible ?? true,
  }
  store.widgets.set(w.id, w)
  appendAdminAudit(store, { id: `aud_${seq}_${Date.now().toString(36)}`, actorId: 'system', actorName: 'System', actorRole: 'admin', module: w.scope, action: 'create', entityId: w.id, entityLabel: w.title, summary: `Created widget: ${w.title}`, occurredAt: nowIso() })
  return w
}

export function toggleWidgetVisibility(store: AdminStore, id: string): AdminWidget {
  const existing = getWidgetById(store, id)
  if (!existing) throw new NotFoundError('AdminWidget', id)
  const updated: AdminWidget = { ...existing, visible: !existing.visible }
  store.widgets.set(id, updated)
  return updated
}

export function getAdminStats(store: AdminStore) {
  return {
    totalUsers: store.users.size,
    activeUsers: Array.from(store.users.values()).filter((u) => u.active).length,
    totalNotifications: store.notifications.size,
    unreadNotifications: listUnreadNotifications(store).length,
    totalTasks: store.tasks.size,
    openTasks: listTasksByStatus(store, 'open').length,
    inProgressTasks: listTasksByStatus(store, 'in_progress').length,
    blockedTasks: listTasksByStatus(store, 'blocked').length,
    doneTasks: listTasksByStatus(store, 'done').length,
    totalApprovals: store.approvals.size,
    pendingApprovals: listPendingApprovals(store).length,
    totalSavedViews: store.savedViews.size,
    totalWidgets: store.widgets.size,
    auditEntries: store.auditLog.length,
    tasksByModule: Object.fromEntries(ADMIN_CONFIG.modules.map((m) => [m, listTasksByModule(store, m).length])) as Record<string, number>,
    approvalsByModule: Object.fromEntries(ADMIN_CONFIG.modules.map((m) => [m, listApprovalsByModule(store, m).length])) as Record<string, number>,
  }
}

export { appendAdminAudit, getAdminUserById, getApprovalById, getNotificationById, getSavedViewById, getTaskById, getWidgetById, listApprovalsByModule, listAuditLog, listNotificationsForRole, listPendingApprovals, listSavedViewsByScope, listTasksByAssignee, listTasksByModule, listTasksByStatus, listUnreadNotifications, listVisibleWidgetsByScope, nextAdminApprovalSequence, nextAdminNotificationSequence, nextAdminTaskSequence, nextAdminUserSequence, nextAdminViewSequence, nextAdminWidgetSequence } from './admin-store'

export type { AdminStore, AdminUser, AdminTask, AdminApproval, AdminNotification, AdminSavedView, AdminWidget, AdminAuditEntry, AdminModule, AdminRole, AdminTaskStatus, AdminTaskPriority, AdminNotificationSeverity, AdminWidgetSize, AdminAuditAction }

void { allowedTaskTransitions, allowedApprovalTransitions } as unknown
