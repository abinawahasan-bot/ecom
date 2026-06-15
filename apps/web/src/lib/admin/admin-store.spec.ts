import { describe, expect, it } from 'vitest'
import {
  appendAdminAudit,
  createAdminStore,
  getAdminUserById,
  getApprovalById,
  getNotificationById,
  getSavedViewById,
  getTaskById,
  getWidgetById,
  listActiveAdminUsers,
  listAdminUsers,
  listAdminUsersByRole,
  listApprovals,
  listApprovalsByModule,
  listAuditLog,
  listAuditLogByActor,
  listAuditLogByModule,
  listDefaultSavedViews,
  listNotifications,
  listNotificationsForRole,
  listPendingApprovals,
  listSavedViews,
  listSavedViewsByOwner,
  listSavedViewsByScope,
  listSharedSavedViews,
  listTasks,
  listTasksByAssignee,
  listTasksByModule,
  listTasksByStatus,
  listUnreadNotifications,
  listVisibleWidgetsByScope,
  listWidgets,
  listWidgetsByScope,
  nextAdminApprovalSequence,
  nextAdminNotificationSequence,
  nextAdminTaskSequence,
  nextAdminUserSequence,
  nextAdminViewSequence,
  nextAdminWidgetSequence,
} from './admin-store'
import type { AdminUser } from './admin-types'

function makeUser(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: 'u1', email: 'a@b.co', fullName: 'A', role: 'admin',
    permissions: ['analytics.view'], active: true,
    createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('admin-store: sequences', () => {
  it('createAdminStore empty', () => {
    const s = createAdminStore()
    expect(s.users.size).toBe(0)
    expect(s.tasks.size).toBe(0)
    expect(s.approvals.size).toBe(0)
    expect(s.savedViews.size).toBe(0)
    expect(s.widgets.size).toBe(0)
    expect(s.auditLog).toEqual([])
  })
  it('next sequences increment', () => {
    const s = createAdminStore()
    expect(nextAdminUserSequence(s)).toBe(1)
    expect(nextAdminUserSequence(s)).toBe(2)
    expect(nextAdminTaskSequence(s)).toBe(1)
    expect(nextAdminApprovalSequence(s)).toBe(1)
    expect(nextAdminViewSequence(s)).toBe(1)
    expect(nextAdminWidgetSequence(s)).toBe(1)
    expect(nextAdminNotificationSequence(s)).toBe(1)
  })
})

describe('admin-store: user helpers', () => {
  it('list/get/filter', () => {
    const s = createAdminStore()
    s.users.set('u1', makeUser({ id: 'u1', fullName: 'Bob', role: 'admin' }))
    s.users.set('u2', makeUser({ id: 'u2', fullName: 'Alice', role: 'manager', active: false }))
    s.users.set('u3', makeUser({ id: 'u3', fullName: 'Eve', role: 'staff' }))
    expect(getAdminUserById(s, 'u1')?.fullName).toBe('Bob')
    expect(getAdminUserById(s, 'nope')).toBeUndefined()
    expect(listAdminUsers(s).map((u) => u.fullName)).toEqual(['Alice', 'Bob', 'Eve'])
    expect(listAdminUsersByRole(s, 'admin').length).toBe(1)
    expect(listActiveAdminUsers(s).length).toBe(2)
  })
})

describe('admin-store: notification helpers', () => {
  it('list/filter unread and by role', () => {
    const s = createAdminStore()
    s.notifications.set('n1', { id: 'n1', severity: 'info', title: 't1', body: 'b1', module: 'admin', audience: ['admin', 'manager'], read: false, createdAt: '2025-01-01T00:00:00.000Z' })
    s.notifications.set('n2', { id: 'n2', severity: 'info', title: 't2', body: 'b2', module: 'admin', audience: ['admin'], read: true, createdAt: '2025-01-02T00:00:00.000Z' })
    expect(getNotificationById(s, 'n1')?.title).toBe('t1')
    expect(listNotifications(s).map((n) => n.id)).toEqual(['n2', 'n1'])
    expect(listUnreadNotifications(s).length).toBe(1)
    expect(listNotificationsForRole(s, 'manager').length).toBe(1)
  })
})

describe('admin-store: task / approval / view / widget helpers', () => {
  it('list/filter tasks', () => {
    const s = createAdminStore()
    s.tasks.set('t1', { id: 't1', title: 'T1', description: 'd', module: 'orders', status: 'open', priority: 'high', reporterId: 'u1', reporterName: 'A', assigneeId: 'u2', assigneeName: 'B', tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-02T00:00:00.000Z' })
    s.tasks.set('t2', { id: 't2', title: 'T2', description: 'd', module: 'inventory', status: 'done', priority: 'low', reporterId: 'u1', reporterName: 'A', tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-03T00:00:00.000Z' })
    expect(getTaskById(s, 't1')?.title).toBe('T1')
    expect(listTasks(s).map((t) => t.id)).toEqual(['t2', 't1'])
    expect(listTasksByStatus(s, 'done').length).toBe(1)
    expect(listTasksByModule(s, 'orders').length).toBe(1)
    expect(listTasksByAssignee(s, 'u2').length).toBe(1)
  })
  it('list/filter approvals', () => {
    const s = createAdminStore()
    s.approvals.set('a1', { id: 'a1', module: 'orders', action: 'refund', status: 'pending', requesterId: 'u1', requesterName: 'A', entityId: 'o1', entityLabel: 'ORD-001', payload: {}, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' })
    expect(getApprovalById(s, 'a1')?.entityLabel).toBe('ORD-001')
    expect(listApprovals(s).length).toBe(1)
    expect(listPendingApprovals(s).length).toBe(1)
    expect(listApprovalsByModule(s, 'orders').length).toBe(1)
  })
  it('list/filter saved views', () => {
    const s = createAdminStore()
    s.savedViews.set('v1', { id: 'v1', name: 'My Open', scope: 'orders', ownerId: 'u1', ownerName: 'A', filters: { status: 'open' }, isShared: false, isDefault: true, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' })
    s.savedViews.set('v2', { id: 'v2', name: 'Team Default', scope: 'orders', ownerId: 'u2', ownerName: 'B', filters: {}, isShared: true, isDefault: false, createdAt: '2025-01-02T00:00:00.000Z', updatedAt: '2025-01-02T00:00:00.000Z' })
    expect(getSavedViewById(s, 'v1')?.name).toBe('My Open')
    expect(listSavedViews(s).length).toBe(2)
    expect(listSavedViewsByScope(s, 'orders').length).toBe(2)
    expect(listSavedViewsByOwner(s, 'u1').length).toBe(1)
    expect(listSharedSavedViews(s).length).toBe(1)
    expect(listDefaultSavedViews(s, 'orders').length).toBe(1)
  })
  it('list/filter widgets', () => {
    const s = createAdminStore()
    s.widgets.set('w1', { id: 'w1', scope: 'analytics', title: 'Revenue', metric: 'total_revenue', size: 'lg', order: 1, visible: true })
    s.widgets.set('w2', { id: 'w2', scope: 'analytics', title: 'Hidden', metric: 'x', size: 'sm', order: 2, visible: false })
    expect(getWidgetById(s, 'w1')?.title).toBe('Revenue')
    expect(listWidgets(s).length).toBe(2)
    expect(listWidgetsByScope(s, 'analytics').length).toBe(2)
    expect(listVisibleWidgetsByScope(s, 'analytics').length).toBe(1)
  })
})

describe('admin-store: audit log', () => {
  it('list/filter audit', () => {
    const s = createAdminStore()
    appendAdminAudit(s, { id: 'a1', actorId: 'u1', actorName: 'A', actorRole: 'admin', module: 'orders', action: 'create', summary: 'did thing', occurredAt: '2025-01-02T00:00:00.000Z' })
    appendAdminAudit(s, { id: 'a2', actorId: 'u2', actorName: 'B', actorRole: 'staff', module: 'inventory', action: 'update', summary: 'other', occurredAt: '2025-01-01T00:00:00.000Z' })
    expect(listAuditLog(s).map((e) => e.id)).toEqual(['a1', 'a2'])
    expect(listAuditLogByActor(s, 'u1').length).toBe(1)
    expect(listAuditLogByModule(s, 'inventory').length).toBe(1)
  })
})
