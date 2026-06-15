import { describe, expect, it } from 'vitest'
import { buildCustomerEmpty, customerCreateSchema, customerAddressSchema, customerNoteSchema, customerActivitySchema, customerStatusToneMap, customerTierToneMap, getCustomerInitials, getCustomerDisplayName, getCustomerPrimaryAddress, getCustomerLifetimeValueTier, formatCustomerCurrency, filterCustomersByQuery, sortCustomersByField } from './customers-ui-helpers'
import type { Customer } from '@/lib/customers/customers-types'

const baseCustomer: Customer = {
  id: 'cus_1', email: 'a@b.co', firstName: 'A', lastName: 'B', status: 'active', tier: 'gold', currency: 'USD',
  phone: '555', acceptsMarketing: true, marketingChannels: ['email'], tags: ['vip', 'newsletter'],
  addresses: [{ id: 'a1', label: 'Home', fullName: 'A B', line1: '1', line2: 'B', city: 'C', postalCode: '0', country: 'US', isDefault: true }],
  notes: [], activity: [], totalOrders: 5, totalSpent: 1500, avgOrderValue: 300, lastOrderAt: '2025-01-01T00:00:00.000Z',
  createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z', locale: 'en-US', timezone: 'UTC', taxExempt: false,
} as Customer

describe('customers UI helpers', () => {
  it('tone maps', () => {
    expect(customerStatusToneMap['active']).toBe('success')
    expect(customerStatusToneMap['blocked']).toBe('danger')
    expect(customerTierToneMap['vip']).toBe('success')
    expect(customerTierToneMap['platinum']).toBe('primary')
  })
  it('initials / displayName', () => {
    expect(getCustomerInitials({ firstName: 'Anna', lastName: 'Bauer' })).toBe('AB')
    expect(getCustomerDisplayName({ firstName: 'Anna', lastName: 'Bauer' })).toBe('Anna Bauer')
  })
  it('primary address', () => {
    expect(getCustomerPrimaryAddress(baseCustomer)).toEqual({ line1: '1', city: 'C', country: 'US' })
    const empty: Customer = { ...baseCustomer, addresses: [] }
    expect(getCustomerPrimaryAddress(empty)).toBeNull()
  })
  it('lifetime value tier', () => {
    expect(getCustomerLifetimeValueTier({ totalSpent: 50000 })).toBe('vip')
    expect(getCustomerLifetimeValueTier({ totalSpent: 7000 })).toBe('high')
    expect(getCustomerLifetimeValueTier({ totalSpent: 3000 })).toBe('mid')
    expect(getCustomerLifetimeValueTier({ totalSpent: 500 })).toBe('small')
    expect(getCustomerLifetimeValueTier({ totalSpent: 50 })).toBe('micro')
  })
  it('format currency', () => {
    expect(formatCustomerCurrency(99.5, 'USD')).toContain('99.5')
    expect(formatCustomerCurrency(50, 'XX')).toContain('50.00')
  })
  it('filter / sort', () => {
    const items: Customer[] = [baseCustomer, { ...baseCustomer, id: 'c2', firstName: 'C', email: 'c@d.co' }]
    expect(filterCustomersByQuery(items, 'a@b').length).toBe(1)
    expect(filterCustomersByQuery(items, 'c@d').length).toBe(1)
    expect(filterCustomersByQuery(items, 'a@b.co c@d.co').length).toBe(0)
    expect(filterCustomersByQuery(items, '').length).toBe(2)
    expect(sortCustomersByField(items, 'name', 'asc')[0]!.firstName).toBe('A')
    expect(sortCustomersByField(items, 'totalSpent', 'desc')[0]!.id).toBe('cus_1')
  })
  it('buildCustomerEmpty', () => {
    const e = buildCustomerEmpty()
    expect(e.email).toBe('')
    expect(e.status).toBe('active')
    expect(e.tier).toBe('standard')
  })
  it('create schema valid / invalid', () => {
    expect(customerCreateSchema.safeParse({ email: 'a@b.co', firstName: 'A', lastName: 'B' }).success).toBe(true)
    expect(customerCreateSchema.safeParse({ email: 'bad', firstName: 'A', lastName: 'B' }).success).toBe(false)
    expect(customerCreateSchema.safeParse({ email: 'a@b.co', firstName: '', lastName: 'B' }).success).toBe(false)
  })
  it('address schema', () => {
    expect(customerAddressSchema.safeParse({ label: 'L', fullName: 'A', line1: '1', city: 'C', postalCode: '0', country: 'US', isDefault: true }).success).toBe(true)
    expect(customerAddressSchema.safeParse({ label: '', fullName: 'A', line1: '1', city: 'C', postalCode: '0', country: 'US', isDefault: true }).success).toBe(false)
  })
  it('note schema', () => {
    expect(customerNoteSchema.safeParse({ body: 'hi', authorId: 'a', authorName: 'A' }).success).toBe(true)
    expect(customerNoteSchema.safeParse({ body: '', authorId: 'a', authorName: 'A' }).success).toBe(false)
  })
  it('activity schema', () => {
    expect(customerActivitySchema.safeParse({ type: 'login', description: 'd' }).success).toBe(true)
    expect(customerActivitySchema.safeParse({ type: '', description: 'd' }).success).toBe(false)
  })
})
