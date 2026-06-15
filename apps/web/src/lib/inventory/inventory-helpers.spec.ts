import { describe, expect, it } from 'vitest'
import { isAlertStatusTransitionAllowed, isAuditStatusTransitionAllowed, isTransferStatusTransitionAllowed, isWarehouseStatusTransitionAllowed, isValidAlertChannel, isValidAlertSeverity, isValidAlertStatus, isValidAuditStatus, isValidAuditType, isValidSkuStatus, isValidTransferStatus, isValidWarehouseStatus, isValidWarehouseType, computeAlertSeverity, assertFound, assertUnique, generateId, nowIso } from './inventory-helpers'
import { NotFoundError, ConflictError } from './inventory-errors'

describe('inventory-helpers', () => {
  it('generateId / nowIso', () => {
    expect(generateId('x')).toMatch(/^x_/)
    expect(new Date(nowIso()).toString()).not.toBe('Invalid Date')
  })
  it('validators', () => {
    expect(isValidSkuStatus('active')).toBe(true)
    expect(isValidSkuStatus('x')).toBe(false)
    expect(isValidWarehouseStatus('active')).toBe(true)
    expect(isValidWarehouseType('own')).toBe(true)
    expect(isValidTransferStatus('pending')).toBe(true)
    expect(isValidAuditStatus('planned')).toBe(true)
    expect(isValidAuditType('cycle')).toBe(true)
    expect(isValidAlertSeverity('critical')).toBe(true)
    expect(isValidAlertStatus('active')).toBe(true)
    expect(isValidAlertChannel('email')).toBe(true)
  })
  it('warehouse transitions', () => {
    expect(isWarehouseStatusTransitionAllowed('active', 'inactive')).toBe(true)
    expect(isWarehouseStatusTransitionAllowed('closed', 'active')).toBe(false)
  })
  it('transfer transitions', () => {
    expect(isTransferStatusTransitionAllowed('draft', 'pending')).toBe(true)
    expect(isTransferStatusTransitionAllowed('received', 'pending')).toBe(false)
  })
  it('audit transitions', () => {
    expect(isAuditStatusTransitionAllowed('planned', 'in_progress')).toBe(true)
    expect(isAuditStatusTransitionAllowed('completed', 'planned')).toBe(false)
  })
  it('alert transitions', () => {
    expect(isAlertStatusTransitionAllowed('active', 'acknowledged')).toBe(true)
    expect(isAlertStatusTransitionAllowed('resolved', 'active')).toBe(false)
  })
  it('computeAlertSeverity', () => {
    expect(computeAlertSeverity(0, 10, 'low_stock')).toBe('critical')
    expect(computeAlertSeverity(5, 10, 'low_stock')).toBe('critical')
    expect(computeAlertSeverity(10, 10, 'low_stock')).toBe('warning')
    expect(computeAlertSeverity(0, 0, 'out_of_stock')).toBe('critical')
  })
  it('assertFound / assertUnique', () => {
    expect(assertFound('x', 'R', 'i')).toBe('x')
    expect(() => assertFound(undefined, 'R', 'i')).toThrow(NotFoundError)
    assertUnique([1, 2, 3], (x) => x === 99, 'd')
    expect(() => assertUnique([1, 2, 3], (x) => x === 2, 'd')).toThrow(ConflictError)
  })
})
