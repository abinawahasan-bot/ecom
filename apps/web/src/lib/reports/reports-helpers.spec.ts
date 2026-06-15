import { describe, expect, it } from 'vitest'
import { generateId, isReportStatusTransitionAllowed, isRunStatusTransitionAllowed, isValidCategory, isValidFilter, isValidFormat, isValidFrequency, isValidMetric, isValidRunStatus, isValidSchedule, isValidStatus, nowIso, validateReportDefinitionInput } from './reports-helpers'

describe('generateId', () => {
  it('returns unique', () => {
    const a = generateId('x')
    const b = generateId('x')
    expect(a).not.toBe(b)
  })
  it('uses prefix', () => { expect(generateId('foo').startsWith('foo_')).toBe(true) })
})

describe('nowIso', () => {
  it('returns ISO', () => { expect(nowIso()).toMatch(/T/) })
})

describe('isValidStatus', () => {
  it('valid', () => { expect(isValidStatus('draft')).toBe(true) })
  it('invalid', () => { expect(isValidStatus('nope')).toBe(false) })
})

describe('isValidCategory', () => {
  it('valid', () => { expect(isValidCategory('sales')).toBe(true) })
  it('invalid', () => { expect(isValidCategory('foo')).toBe(false) })
})

describe('isValidFormat', () => {
  it('valid', () => { expect(isValidFormat('csv')).toBe(true) })
  it('invalid', () => { expect(isValidFormat('xml')).toBe(false) })
})

describe('isValidFrequency', () => {
  it('valid', () => { expect(isValidFrequency('daily')).toBe(true) })
  it('invalid', () => { expect(isValidFrequency('hourly')).toBe(false) })
})

describe('isValidMetric', () => {
  it('valid', () => { expect(isValidMetric('revenue')).toBe(true) })
  it('invalid', () => { expect(isValidMetric('profit_per_employee')).toBe(false) })
})

describe('isValidRunStatus', () => {
  it('valid', () => { expect(isValidRunStatus('queued')).toBe(true) })
  it('invalid', () => { expect(isValidRunStatus('done')).toBe(false) })
})

describe('isValidFilter', () => {
  it('valid', () => { expect(isValidFilter({ field: 'x', operator: 'eq', value: 1 })).toBe(true) })
  it('missing field', () => { expect(isValidFilter({ field: '', operator: 'eq', value: 1 })).toBe(false) })
  it('bad op', () => { expect(isValidFilter({ field: 'x', operator: 'regex' as 'eq', value: 1 })).toBe(false) })
})

describe('isValidSchedule', () => {
  it('null is valid', () => { expect(isValidSchedule(null)).toBe(true) })
  it('valid daily', () => { expect(isValidSchedule({ frequency: 'daily', hourOfDay: 9, timezone: 'UTC' })).toBe(true) })
  it('bad hour', () => { expect(isValidSchedule({ frequency: 'daily', hourOfDay: 25, timezone: 'UTC' })).toBe(false) })
  it('weekly missing day', () => { expect(isValidSchedule({ frequency: 'weekly', hourOfDay: 9, timezone: 'UTC' })).toBe(false) })
  it('monthly bad day', () => { expect(isValidSchedule({ frequency: 'monthly', hourOfDay: 9, timezone: 'UTC', dayOfMonth: 0 })).toBe(false) })
})

describe('isReportStatusTransitionAllowed', () => {
  it('draft to scheduled', () => { expect(isReportStatusTransitionAllowed('draft', 'scheduled')).toBe(true) })
  it('draft to completed', () => { expect(isReportStatusTransitionAllowed('draft', 'completed')).toBe(false) })
  it('completed to archived', () => { expect(isReportStatusTransitionAllowed('completed', 'archived')).toBe(true) })
  it('archived to draft', () => { expect(isReportStatusTransitionAllowed('archived', 'draft')).toBe(true) })
})

describe('isRunStatusTransitionAllowed', () => {
  it('queued to running', () => { expect(isRunStatusTransitionAllowed('queued', 'running')).toBe(true) })
  it('succeeded to failed', () => { expect(isRunStatusTransitionAllowed('succeeded', 'failed')).toBe(false) })
  it('running to succeeded', () => { expect(isRunStatusTransitionAllowed('running', 'succeeded')).toBe(true) })
})

describe('validateReportDefinitionInput', () => {
  const base = { name: 'R1', description: 'd', metrics: ['revenue'], dimensions: ['date'], columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }], filters: [], recipients: [], tags: [], formats: ['csv'], category: 'sales' }
  it('valid', () => { expect(() => validateReportDefinitionInput(base)).not.toThrow() })
  it('empty name', () => { expect(() => validateReportDefinitionInput({ ...base, name: '' })).toThrow() })
  it('no metrics', () => { expect(() => validateReportDefinitionInput({ ...base, metrics: [] })).toThrow() })
  it('no dimensions', () => { expect(() => validateReportDefinitionInput({ ...base, dimensions: [] })).toThrow() })
  it('no columns', () => { expect(() => validateReportDefinitionInput({ ...base, columns: [] })).toThrow() })
  it('no formats', () => { expect(() => validateReportDefinitionInput({ ...base, formats: [] })).toThrow() })
  it('bad category', () => { expect(() => validateReportDefinitionInput({ ...base, category: 'foo' })).toThrow() })
  it('bad metric', () => { expect(() => validateReportDefinitionInput({ ...base, metrics: ['xyz'] })).toThrow() })
  it('bad dimension', () => { expect(() => validateReportDefinitionInput({ ...base, dimensions: ['xyz'] })).toThrow() })
  it('bad format', () => { expect(() => validateReportDefinitionInput({ ...base, formats: ['xml'] })).toThrow() })
  it('too many tags', () => { expect(() => validateReportDefinitionInput({ ...base, tags: new Array(25).fill('t') })).toThrow() })
  it('too many columns', () => { expect(() => validateReportDefinitionInput({ ...base, columns: new Array(40).fill({ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }) })).toThrow() })
  it('description too long', () => { expect(() => validateReportDefinitionInput({ ...base, description: 'x'.repeat(3000) })).toThrow() })
})
