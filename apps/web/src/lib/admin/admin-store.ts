import type { AdminAuditEntry, AdminStore } from './admin-types'

export function createAdminStore(): AdminStore {
  return {
    users: new Map(),
    notifications: new Map(),
    tasks: new Map(),
    approvals: new Map(),
    savedViews: new Map(),
    auditLog: [],
    widgets: new Map(),
    userSequence: 0,
    taskSequence: 0,
    approvalSequence: 0,
    viewSequence: 0,
    widgetSequence: 0,
    notificationSequence: 0,
  }
}

export function getAdminUserById(store: AdminStore, id: string) { return store.users.get(id) }
export function listAdminUsers(store: AdminStore) { return Array.from(store.users.values()).sort((a, b) => a.fullName.localeCompare(b.fullName)) }
export function listAdminUsersByRole(store: AdminStore, role: string) { return listAdminUsers(store).filter((u) => u.role === role) }
export function listActiveAdminUsers(store: AdminStore) { return listAdminUsers(store).filter((u) => u.active) }

export function getNotificationById(store: AdminStore, id: string) { return store.notifications.get(id) }
export function listNotifications(store: AdminStore) { return Array.from(store.notifications.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
export function listUnreadNotifications(store: AdminStore) { return listNotifications(store).filter((n) => !n.read) }
export function listNotificationsForRole(store: AdminStore, role: string) { return listNotifications(store).filter((n) => n.audience.includes(role as never)) }

export function getTaskById(store: AdminStore, id: string) { return store.tasks.get(id) }
export function listTasks(store: AdminStore) { return Array.from(store.tasks.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }
export function listTasksByStatus(store: AdminStore, status: string) { return listTasks(store).filter((t) => t.status === status) }
export function listTasksByModule(store: AdminStore, module: string) { return listTasks(store).filter((t) => t.module === module) }
export function listTasksByAssignee(store: AdminStore, assigneeId: string) { return listTasks(store).filter((t) => t.assigneeId === assigneeId) }

export function getApprovalById(store: AdminStore, id: string) { return store.approvals.get(id) }
export function listApprovals(store: AdminStore) { return Array.from(store.approvals.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
export function listPendingApprovals(store: AdminStore) { return listApprovals(store).filter((a) => a.status === 'pending') }
export function listApprovalsByModule(store: AdminStore, module: string) { return listApprovals(store).filter((a) => a.module === module) }

export function getSavedViewById(store: AdminStore, id: string) { return store.savedViews.get(id) }
export function listSavedViews(store: AdminStore) { return Array.from(store.savedViews.values()).sort((a, b) => a.name.localeCompare(b.name)) }
export function listSavedViewsByScope(store: AdminStore, scope: string) { return listSavedViews(store).filter((v) => v.scope === scope) }
export function listSavedViewsByOwner(store: AdminStore, ownerId: string) { return listSavedViews(store).filter((v) => v.ownerId === ownerId) }
export function listSharedSavedViews(store: AdminStore) { return listSavedViews(store).filter((v) => v.isShared) }
export function listDefaultSavedViews(store: AdminStore, scope: string) { return listSavedViewsByScope(store, scope).filter((v) => v.isDefault) }

export function getWidgetById(store: AdminStore, id: string) { return store.widgets.get(id) }
export function listWidgets(store: AdminStore) { return Array.from(store.widgets.values()).sort((a, b) => a.order - b.order) }
export function listWidgetsByScope(store: AdminStore, scope: string) { return listWidgets(store).filter((w) => w.scope === scope) }
export function listVisibleWidgetsByScope(store: AdminStore, scope: string) { return listWidgetsByScope(store, scope).filter((w) => w.visible) }

export function listAuditLog(store: AdminStore): AdminAuditEntry[] { return store.auditLog.slice().sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)) }
export function listAuditLogByActor(store: AdminStore, actorId: string) { return listAuditLog(store).filter((e) => e.actorId === actorId) }
export function listAuditLogByModule(store: AdminStore, module: string) { return listAuditLog(store).filter((e) => e.module === module) }

export function nextAdminUserSequence(store: AdminStore) { store.userSequence += 1; return store.userSequence }
export function nextAdminTaskSequence(store: AdminStore) { store.taskSequence += 1; return store.taskSequence }
export function nextAdminApprovalSequence(store: AdminStore) { store.approvalSequence += 1; return store.approvalSequence }
export function nextAdminViewSequence(store: AdminStore) { store.viewSequence += 1; return store.viewSequence }
export function nextAdminWidgetSequence(store: AdminStore) { store.widgetSequence += 1; return store.widgetSequence }
export function nextAdminNotificationSequence(store: AdminStore) { store.notificationSequence += 1; return store.notificationSequence }

export function appendAdminAudit(store: AdminStore, entry: AdminAuditEntry): void { store.auditLog.push(entry) }
