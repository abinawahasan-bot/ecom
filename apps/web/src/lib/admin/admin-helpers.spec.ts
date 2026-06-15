import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatModule,
  formatNotificationSeverity,
  formatRelative,
  formatRole,
  formatTaskPriority,
  formatTaskStatus,
  generateId,
  generatePaddedCode,
  generateRandomToken,
  isOverdue,
  isValidApprovalStatus,
  isValidEmail,
  isValidModule,
  isValidNotificationSeverity,
  isValidRole,
  isValidTaskPriority,
  isValidTaskStatus,
  isValidWidgetSize,
  notificationSeverityTone,
  nowIso,
  taskPriorityTone,
  taskStatusTone,
  truncate,
  wordCount,
} from './admin-helpers'

describe('admin-helpers: generators', () => {
  it('generateId / PaddedCode / RandomToken', () => {
    expect(generateId('x').startsWith('x_')).toBe(true)
    expect(generatePaddedCode('USR', 7)).toBe('USR-000007')
    const t = generateRandomToken(8)
    expect(t.length).toBe(8)
    expect(t).toMatch(/^[A-Z0-9]+$/)
  })
  it('nowIso returns ISO', () => {
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})

describe('admin-helpers: validators', () => {
  it('role / module / email / task status / priority / approval / severity / widget size', () => {
    expect(isValidRole('admin')).toBe(true)
    expect(isValidRole('xx')).toBe(false)
    expect(isValidModule('orders')).toBe(true)
    expect(isValidModule('xx')).toBe(false)
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('bad')).toBe(false)
    expect(isValidTaskStatus('open')).toBe(true)
    expect(isValidTaskStatus('xx')).toBe(false)
    expect(isValidTaskPriority('urgent')).toBe(true)
    expect(isValidTaskPriority('xx')).toBe(false)
    expect(isValidApprovalStatus('pending')).toBe(true)
    expect(isValidApprovalStatus('xx')).toBe(false)
    expect(isValidNotificationSeverity('info')).toBe(true)
    expect(isValidNotificationSeverity('xx')).toBe(false)
    expect(isValidWidgetSize('md')).toBe(true)
    expect(isValidWidgetSize('xx')).toBe(false)
  })
})

describe('admin-helpers: formatters', () => {
  it('formatDate / DateTime fallback em-dash', () => {
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
  })
  it('formatRelative', () => {
    expect(formatRelative(undefined)).toBe('—')
    expect(formatRelative('not-a-date')).toBe('—')
    expect(formatRelative(new Date(Date.now() - 60_000).toISOString())).toBe('1m ago')
    expect(formatRelative(new Date(Date.now() - 2 * 3_600_000).toISOString())).toBe('2h ago')
  })
  it('formatRole / Module / TaskStatus / Priority / Severity', () => {
    expect(formatRole('super_admin')).toBe('Super Admin')
    expect(formatModule('orders')).toBe('Orders')
    expect(formatTaskStatus('in_progress')).toBe('In progress')
    expect(formatTaskStatus('done')).toBe('Done')
    expect(formatTaskPriority('urgent')).toBe('Urgent')
    expect(formatNotificationSeverity('warning')).toBe('Warning')
  })
  it('tones', () => {
    expect(taskStatusTone('done')).toBe('success')
    expect(taskStatusTone('open')).toBe('warning')
    expect(taskStatusTone('blocked')).toBe('danger')
    expect(taskPriorityTone('urgent')).toBe('danger')
    expect(taskPriorityTone('high')).toBe('warning')
    expect(taskPriorityTone('normal')).toBe('info')
    expect(taskPriorityTone('low')).toBe('neutral')
    expect(notificationSeverityTone('danger')).toBe('danger')
    expect(notificationSeverityTone('success')).toBe('success')
    expect(notificationSeverityTone('info')).toBe('info')
    expect(notificationSeverityTone('warning')).toBe('warning')
  })
  it('truncate / wordCount', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence here', 10).length).toBe(10)
    expect(wordCount('hello world')).toBe(2)
    expect(wordCount('')).toBe(0)
  })
  it('isOverdue', () => {
    expect(isOverdue(undefined, 'open')).toBe(false)
    expect(isOverdue('2099-01-01T00:00:00.000Z', 'open')).toBe(false)
    expect(isOverdue('2020-01-01T00:00:00.000Z', 'open')).toBe(true)
    expect(isOverdue('2020-01-01T00:00:00.000Z', 'done')).toBe(false)
  })
})
