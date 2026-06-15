import { describe, expect, it } from 'vitest'
import {
  assertCanAct,
  cancelAdminApproval,
  createAdminApproval,
  createAdminNotification,
  createAdminSavedView,
  createAdminTask,
  createAdminUser,
  createAdminWidget,
  decideAdminApproval,
  deleteAdminSavedView,
  deleteAdminTask,
  deleteAdminUser,
  getAdminStats,
  listAdminUsersWithPermission,
  markNotificationRead,
  toggleWidgetVisibility,
  updateAdminTask,
  updateAdminUser,
} from './admin-service'
import { createAdminStore } from './admin-store'

function seed(): ReturnType<typeof createAdminStore> {
  const s = createAdminStore()
  const admin = createAdminUser(s, { email: 'admin@meridian.test', fullName: 'Admin', role: 'admin' })
  const manager = createAdminUser(s, { email: 'mgr@meridian.test', fullName: 'Manager', role: 'manager' })
  const staff = createAdminUser(s, { email: 'staff@meridian.test', fullName: 'Staff', role: 'staff' })
  return { s, admin, manager, staff } as never
}

function boot(): { s: ReturnType<typeof createAdminStore>; admin: ReturnType<typeof createAdminUser>; manager: ReturnType<typeof createAdminUser>; staff: ReturnType<typeof createAdminUser> } {
  const s = createAdminStore()
  const admin = createAdminUser(s, { email: 'admin@meridian.test', fullName: 'Admin', role: 'admin' })
  const manager = createAdminUser(s, { email: 'mgr@meridian.test', fullName: 'Manager', role: 'manager' })
  const staff = createAdminUser(s, { email: 'staff@meridian.test', fullName: 'Staff', role: 'staff' })
  return { s, admin, manager, staff }
}

void seed

describe('admin-service: users', () => {
  it('createAdminUser validates and creates', () => {
    const s = createAdminStore()
    const u = createAdminUser(s, { email: 'a@b.co', fullName: 'Alice', role: 'admin' })
    expect(u.email).toBe('a@b.co')
    expect(u.permissions.length).toBeGreaterThan(0)
    expect(s.auditLog.length).toBe(1)
  })
  it('createAdminUser rejects invalid', () => {
    const s = createAdminStore()
    expect(() => createAdminUser(s, { email: 'bad', fullName: 'X', role: 'admin' })).toThrow(/email/i)
    expect(() => createAdminUser(s, { email: 'a@b.co', fullName: '', role: 'admin' })).toThrow(/name/i)
    expect(() => createAdminUser(s, { email: 'a@b.co', fullName: 'A', role: 'xx' as 'admin' })).toThrow(/role/i)
  })
  it('createAdminUser rejects duplicate email', () => {
    const s = createAdminStore()
    createAdminUser(s, { email: 'a@b.co', fullName: 'A', role: 'admin' })
    expect(() => createAdminUser(s, { email: 'a@b.co', fullName: 'B', role: 'admin' })).toThrow(/exists/i)
    expect(() => createAdminUser(s, { email: 'A@B.CO', fullName: 'C', role: 'admin' })).toThrow(/exists/i)
  })
  it('updateAdminUser and delete', () => {
    const s = createAdminStore()
    const u = createAdminUser(s, { email: 'a@b.co', fullName: 'A', role: 'staff' })
    const u2 = updateAdminUser(s, u.id, { fullName: 'Updated', active: false })
    expect(u2.fullName).toBe('Updated')
    expect(u2.active).toBe(false)
    deleteAdminUser(s, u.id)
    expect(s.users.size).toBe(0)
  })
  it('updateAdminUser 404 and validates', () => {
    const s = createAdminStore()
    expect(() => updateAdminUser(s, 'nope', { fullName: 'X' })).toThrow(/not found/i)
    const u = createAdminUser(s, { email: 'a@b.co', fullName: 'A', role: 'admin' })
    expect(() => updateAdminUser(s, u.id, { role: 'xx' as 'admin' })).toThrow(/role/i)
  })
  it('assertCanAct: allows/denies perms and 404s', () => {
    const s = createAdminStore()
    const u = createAdminUser(s, { email: 'a@b.co', fullName: 'A', role: 'staff' })
    expect(() => assertCanAct(s, u.id, 'orders.refund')).toThrow(/permission/i)
    expect(() => assertCanAct(s, u.id, 'orders.view')).not.toThrow()
    expect(() => assertCanAct(s, 'nope', 'orders.view')).toThrow(/not found/i)
    updateAdminUser(s, u.id, { active: false })
    expect(() => assertCanAct(s, u.id, 'orders.view')).toThrow(/inactive/i)
  })
  it('listAdminUsersWithPermission filters by role and perms', () => {
    const { s, admin, manager } = boot()
    expect(listAdminUsersWithPermission(s, 'orders.refund').map((u) => u.id).sort()).toEqual([admin.id, manager.id].sort())
  })
})

describe('admin-service: tasks', () => {
  it('createAdminTask validates', () => {
    const { s, manager } = boot()
    const t = createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })
    expect(t.status).toBe('open')
    expect(t.priority).toBe('normal')
  })
  it('createAdminTask rejects invalid', () => {
    const { s, manager } = boot()
    expect(() => createAdminTask(s, { title: '', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })).toThrow(/title/i)
    expect(() => createAdminTask(s, { title: 'T', description: '', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })).toThrow(/description/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'xx' as 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })).toThrow(/module/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', status: 'xx' as 'open', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })).toThrow(/status/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: 'nope', reporterName: 'X', assigneeId: manager.id, assigneeName: manager.fullName })).toThrow(/not found/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: 'nope', assigneeName: 'X' })).toThrow(/not found/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName })).toThrow(/assignee/i)
  })
  it('createAdminTask rejects past dueAt and too many tags', () => {
    const { s, manager } = boot()
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName, dueAt: '2020-01-01' })).toThrow(/future/i)
    expect(() => createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName, tags: Array.from({ length: 25 }) })).toThrow(/tags/i)
  })
  it('updateAdminTask respects transitions', () => {
    const { s, manager } = boot()
    const t = createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })
    const t2 = updateAdminTask(s, t.id, { status: 'in_progress' })
    expect(t2.status).toBe('in_progress')
    expect(() => updateAdminTask(s, t.id, { status: 'in_progress' })).toThrow(/transition/i)
    const t3 = updateAdminTask(s, t.id, { status: 'done' })
    expect(t3.status).toBe('done')
    expect(t3.completedAt).toBeDefined()
  })
  it('deleteAdminTask', () => {
    const { s, manager } = boot()
    const t = createAdminTask(s, { title: 'T', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })
    deleteAdminTask(s, t.id)
    expect(s.tasks.size).toBe(0)
  })
})

describe('admin-service: approvals', () => {
  it('createAdminApproval and decide', () => {
    const { s, admin, manager } = boot()
    const a = createAdminApproval(s, { module: 'orders', action: 'refund', requesterId: manager.id, requesterName: manager.fullName, entityId: 'o1', entityLabel: 'ORD-001', payload: { amount: 100 } })
    expect(a.status).toBe('pending')
    const d = decideAdminApproval(s, a.id, admin.id, admin.fullName, 'approved', 'looks good')
    expect(d.status).toBe('approved')
    expect(d.reason).toBe('looks good')
  })
  it('decide invalid transition', () => {
    const { s, admin, manager } = boot()
    const a = createAdminApproval(s, { module: 'orders', action: 'refund', requesterId: manager.id, requesterName: manager.fullName, entityId: 'o1', entityLabel: 'ORD-001', payload: {} })
    decideAdminApproval(s, a.id, admin.id, admin.fullName, 'approved')
    expect(() => decideAdminApproval(s, a.id, admin.id, admin.fullName, 'approved')).toThrow(/decide/i)
  })
  it('cancelAdminApproval', () => {
    const { s, manager } = boot()
    const a = createAdminApproval(s, { module: 'orders', action: 'refund', requesterId: manager.id, requesterName: manager.fullName, entityId: 'o1', entityLabel: 'ORD-001', payload: {} })
    const c = cancelAdminApproval(s, a.id)
    expect(c.status).toBe('cancelled')
  })
  it('createAdminApproval validates', () => {
    const { s, manager } = boot()
    expect(() => createAdminApproval(s, { module: 'xx' as 'orders', action: 'refund', requesterId: manager.id, requesterName: manager.fullName, entityId: 'o1', entityLabel: 'ORD', payload: {} })).toThrow(/module/i)
    expect(() => createAdminApproval(s, { module: 'orders', action: 'refund', requesterId: 'nope', requesterName: 'X', entityId: 'o1', entityLabel: 'ORD', payload: {} })).toThrow(/not found/i)
  })
})

describe('admin-service: notifications', () => {
  it('createAdminNotification and markNotificationRead', () => {
    const s = createAdminStore()
    const n = createAdminNotification(s, { severity: 'warning', title: 'Low stock', body: 'SKU low', module: 'inventory', audience: ['admin', 'manager'] })
    expect(n.read).toBe(false)
    const n2 = markNotificationRead(s, n.id)
    expect(n2.read).toBe(true)
    expect(n2.readAt).toBeDefined()
    markNotificationRead(s, n.id)
  })
  it('createAdminNotification validates', () => {
    const s = createAdminStore()
    expect(() => createAdminNotification(s, { severity: 'info', title: '', body: 'b', module: 'orders', audience: ['admin'] })).toThrow(/title/i)
    expect(() => createAdminNotification(s, { severity: 'info', title: 't', body: '', module: 'orders', audience: ['admin'] })).toThrow(/body/i)
    expect(() => createAdminNotification(s, { severity: 'xx' as 'info', title: 't', body: 'b', module: 'orders', audience: ['admin'] })).toThrow(/severity/i)
    expect(() => createAdminNotification(s, { severity: 'info', title: 't', body: 'b', module: 'orders', audience: [] })).toThrow(/audience/i)
    expect(() => createAdminNotification(s, { severity: 'info', title: 't', body: 'b', module: 'orders', audience: ['xx' as 'admin'] })).toThrow(/role/i)
  })
  it('markNotificationRead 404', () => {
    const s = createAdminStore()
    expect(() => markNotificationRead(s, 'nope')).toThrow(/not found/i)
  })
})

describe('admin-service: saved views and widgets', () => {
  it('createAdminSavedView and delete', () => {
    const { s, manager } = boot()
    const v = createAdminSavedView(s, { name: 'My View', scope: 'orders', ownerId: manager.id, ownerName: manager.fullName, filters: { status: 'open' }, isShared: true, isDefault: true })
    expect(v.name).toBe('My View')
    expect(v.isShared).toBe(true)
    deleteAdminSavedView(s, v.id)
    expect(s.savedViews.size).toBe(0)
  })
  it('createAdminSavedView validates', () => {
    const { s, manager } = boot()
    expect(() => createAdminSavedView(s, { name: '', scope: 'orders', ownerId: manager.id, ownerName: manager.fullName, filters: {} })).toThrow(/name/i)
    expect(() => createAdminSavedView(s, { name: 'V', scope: 'xx' as 'orders', ownerId: manager.id, ownerName: manager.fullName, filters: {} })).toThrow(/scope/i)
    expect(() => createAdminSavedView(s, { name: 'V', scope: 'orders', ownerId: 'nope', ownerName: 'X', filters: {} })).toThrow(/not found/i)
    const longKey = 'k'.repeat(100)
    expect(() => createAdminSavedView(s, { name: 'V', scope: 'orders', ownerId: manager.id, ownerName: manager.fullName, filters: { [longKey]: 'v' } })).toThrow(/filter/i)
  })
  it('createAdminWidget and toggle', () => {
    const s = createAdminStore()
    const w = createAdminWidget(s, { scope: 'analytics', title: 'Revenue', metric: 'total_revenue', size: 'lg' })
    expect(w.order).toBe(0)
    const w2 = createAdminWidget(s, { scope: 'analytics', title: 'AOV', metric: 'avg_order_value', size: 'md' })
    expect(w2.order).toBe(1)
    const t = toggleWidgetVisibility(s, w.id)
    expect(t.visible).toBe(false)
  })
  it('createAdminWidget validates', () => {
    const s = createAdminStore()
    expect(() => createAdminWidget(s, { scope: 'xx' as 'analytics', title: 't', metric: 'm', size: 'md' })).toThrow(/scope/i)
    expect(() => createAdminWidget(s, { scope: 'analytics', title: '', metric: 'm', size: 'md' })).toThrow(/title/i)
    expect(() => createAdminWidget(s, { scope: 'analytics', title: 't', metric: 'm', size: 'xx' as 'md' })).toThrow(/size/i)
  })
  it('createAdminWidget rejects over cap', () => {
    const s = createAdminStore()
    for (let i = 0; i < 40; i += 1) createAdminWidget(s, { scope: 'analytics', title: `W${i}`, metric: 'm', size: 'sm' })
    expect(() => createAdminWidget(s, { scope: 'analytics', title: 'over', metric: 'm', size: 'sm' })).toThrow(/too many/i)
  })
})

describe('admin-service: stats', () => {
  it('getAdminStats aggregates', () => {
    const { s, manager } = boot()
    createAdminTask(s, { title: 'T1', description: 'D', module: 'orders', reporterId: manager.id, reporterName: manager.fullName, assigneeId: manager.id, assigneeName: manager.fullName })
    createAdminApproval(s, { module: 'finance', action: 'refund', requesterId: manager.id, requesterName: manager.fullName, entityId: 'f1', entityLabel: 'FIN-001', payload: {} })
    const stats = getAdminStats(s)
    expect(stats.totalUsers).toBe(3)
    expect(stats.activeUsers).toBe(3)
    expect(stats.openTasks).toBe(1)
    expect(stats.pendingApprovals).toBe(1)
    expect(stats.auditEntries).toBeGreaterThan(0)
  })
})
