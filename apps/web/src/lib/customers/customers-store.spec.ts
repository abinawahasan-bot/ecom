import { describe, expect, it } from 'vitest'
import { appendAudit, createCustomersStore, getCustomerByEmail, getCustomerById, listAllCustomers, listCustomersByStatus, listCustomersByTag, listCustomersByTier, nextSequence } from './customers-store'

function seed(store: ReturnType<typeof createCustomersStore>) {
  store.customers.set('c1', { id: 'c1', email: 'a@b.co', firstName: 'A', lastName: 'A', status: 'active', tier: 'gold', currency: 'USD', locale: 'en', timezone: 'UTC', taxExempt: false, acceptsMarketing: true, marketingChannels: ['email'], addresses: [], notes: [], activity: [], tags: ['vip'], totalOrders: 0, totalSpent: 0, avgOrderValue: 0, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-02T00:00:00.000Z' })
  store.customers.set('c2', { id: 'c2', email: 'b@b.co', firstName: 'B', lastName: 'B', status: 'blocked', tier: 'standard', currency: 'USD', locale: 'en', timezone: 'UTC', taxExempt: false, acceptsMarketing: false, marketingChannels: [], addresses: [], notes: [], activity: [], tags: [], totalOrders: 0, totalSpent: 0, avgOrderValue: 0, createdAt: '2025-01-03T00:00:00.000Z', updatedAt: '2025-01-04T00:00:00.000Z' })
}

describe('customers-store', () => {
  it('createCustomersStore empty', () => {
    const s = createCustomersStore()
    expect(s.customers.size).toBe(0)
    expect(s.sequence).toBe(0)
  })
  it('sequences', () => {
    const s = createCustomersStore()
    expect(nextSequence(s)).toBe(1)
    expect(nextSequence(s)).toBe(2)
  })
  it('get / list / filter', () => {
    const s = createCustomersStore()
    seed(s)
    expect(getCustomerById(s, 'c1')?.firstName).toBe('A')
    expect(getCustomerById(s, 'nope')).toBeUndefined()
    expect(getCustomerByEmail(s, 'B@B.CO')?.id).toBe('c2')
    expect(getCustomerByEmail(s, 'nope')).toBeUndefined()
    expect(listAllCustomers(s).length).toBe(2)
    expect(listCustomersByStatus(s, 'active').length).toBe(1)
    expect(listCustomersByTier(s, 'gold').length).toBe(1)
    expect(listCustomersByTag(s, 'vip').length).toBe(1)
  })
  it('appendAudit', () => {
    const s = createCustomersStore()
    appendAudit(s, 'x', { y: 1 })
    expect(s.auditLog.length).toBe(1)
  })
})
