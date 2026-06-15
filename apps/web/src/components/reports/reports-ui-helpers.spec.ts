import { describe, expect, it } from 'vitest'
import { badgeTone, formatBytes, formatDuration, formatTimestamp, reportCategoryLabels, reportFormatLabels, reportRunStatusToneMap, reportStatusToneMap } from './reports-ui-helpers'

describe('tone maps', () => {
  it('covers all statuses', () => {
    expect(reportStatusToneMap.draft).toBe('neutral')
    expect(reportStatusToneMap.completed).toBe('success')
  })
  it('covers all run statuses', () => {
    expect(reportRunStatusToneMap.queued).toBe('neutral')
  })
})

describe('labels', () => {
  it('has all category labels', () => {
    expect(reportCategoryLabels.sales).toBe('Sales')
    expect(reportCategoryLabels.custom).toBe('Custom')
  })
  it('has all format labels', () => {
    expect(reportFormatLabels.csv).toBe('CSV')
  })
})

describe('badgeTone', () => {
  it('known tone', () => { expect(badgeTone('success').background).toBe('#dcfce7') })
  it('fallback', () => { expect(badgeTone('xyz').background).toBe('#e5e7eb') })
})

describe('formatters', () => {
  it('formatTimestamp empty', () => { expect(formatTimestamp(undefined)).toBe('—') })
  it('formatTimestamp valid', () => { expect(formatTimestamp('2025-01-01T00:00:00Z')).not.toBe('—') })
  it('formatDuration ms', () => { expect(formatDuration(500)).toBe('500ms') })
  it('formatDuration s', () => { expect(formatDuration(1500)).toBe('1.5s') })
  it('formatDuration m', () => { expect(formatDuration(65000)).toBe('1m 5s') })
  it('formatBytes B', () => { expect(formatBytes(500)).toBe('500 B') })
  it('formatBytes KB', () => { expect(formatBytes(2048)).toBe('2.0 KB') })
  it('formatBytes MB', () => { expect(formatBytes(2097152)).toBe('2.0 MB') })
})
