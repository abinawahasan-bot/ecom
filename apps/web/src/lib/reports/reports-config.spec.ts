import { describe, expect, it } from 'vitest'
import { REPORTS_CONFIG } from './reports-config'

describe('REPORTS_CONFIG', () => {
  it('has statuses', () => { expect(REPORTS_CONFIG.statuses.length).toBeGreaterThan(0) })
  it('has categories', () => { expect(REPORTS_CONFIG.categories.length).toBeGreaterThan(0) })
  it('has formats', () => { expect(REPORTS_CONFIG.formats.length).toBeGreaterThan(0) })
  it('has metrics', () => { expect(REPORTS_CONFIG.metrics.length).toBeGreaterThan(0) })
  it('has dimensions', () => { expect(REPORTS_CONFIG.dimensions.length).toBeGreaterThan(0) })
  it('has groupings', () => { expect(REPORTS_CONFIG.groupings.length).toBeGreaterThan(0) })
  it('has reasonable limits', () => {
    expect(REPORTS_CONFIG.maxNameLength).toBeGreaterThan(0)
    expect(REPORTS_CONFIG.maxConcurrentRuns).toBeGreaterThan(0)
  })
})
