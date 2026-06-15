import { ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError } from './customers-errors'
import { CUSTOMERS_CONFIG } from './customers-config'
import { generateId, isValidActivityType, isValidStatus, isValidTier, nowIso } from './customers-helpers'
import { appendAudit, getCustomerByEmail, getCustomerById, listAllCustomers, nextSequence } from './customers-store'
import type { Customer, CustomerAddress, CustomerNote, CustomerStore } from './customers-types'

export interface CreateCustomerInput {
  email: string
  firstName: string
  lastName: string
  phone?: string
  status?: 'active' | 'inactive' | 'blocked' | 'pending'
  tier?: 'standard' | 'silver' | 'gold' | 'platinum' | 'vip'
  currency?: string
  locale?: string
  timezone?: string
  company?: string
  vatNumber?: string
  taxExempt?: boolean
  dateOfBirth?: string
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say'
  acceptsMarketing?: boolean
  marketingChannels?: Array<'email' | 'sms' | 'push'>
  tags?: string[]
}

function isValidEmail(s: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) }

function validateCreate(input: CreateCustomerInput): void {
  if (!input.email || !isValidEmail(input.email) || input.email.length > CUSTOMERS_CONFIG.maxEmailLength) throw new ValidationError(`Valid email required (≤${CUSTOMERS_CONFIG.maxEmailLength} chars)`, 'email')
  if (!input.firstName || typeof input.firstName !== 'string' || input.firstName.length > CUSTOMERS_CONFIG.maxFirstNameLength) throw new ValidationError(`First name is required and must be ≤${CUSTOMERS_CONFIG.maxFirstNameLength} chars`, 'firstName')
  if (!input.lastName || typeof input.lastName !== 'string' || input.lastName.length > CUSTOMERS_CONFIG.maxLastNameLength) throw new ValidationError(`Last name is required and must be ≤${CUSTOMERS_CONFIG.maxLastNameLength} chars`, 'lastName')
  if (input.phone !== undefined && (typeof input.phone !== 'string' || input.phone.length > CUSTOMERS_CONFIG.maxPhoneLength)) throw new ValidationError(`Phone must be ≤${CUSTOMERS_CONFIG.maxPhoneLength} chars`, 'phone')
  if (input.status !== undefined && !isValidStatus(input.status)) throw new ValidationError('Invalid status', 'status')
  if (input.tier !== undefined && !isValidTier(input.tier)) throw new ValidationError('Invalid tier', 'tier')
  if (input.tags && (input.tags.length > CUSTOMERS_CONFIG.maxTagCount || input.tags.some((t) => typeof t !== 'string' || t.length > 32))) throw new ValidationError(`Tags must be ≤${CUSTOMERS_CONFIG.maxTagCount} strings of ≤32 chars`, 'tags')
  if (input.marketingChannels && !input.marketingChannels.every((c) => ['email', 'sms', 'push'].includes(c))) throw new ValidationError('Invalid marketing channel', 'marketingChannels')
}

export function createCustomer(store: CustomerStore, input: CreateCustomerInput): Customer {
  validateCreate(input)
  if (getCustomerByEmail(store, input.email)) throw new ConflictError(`Email '${input.email}' already exists`, 'email')
  const id = generateId('cus')
  const now = nowIso()
  const customer: Customer = {
    id, email: input.email.toLowerCase(), firstName: input.firstName, lastName: input.lastName,
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    status: input.status ?? 'active', tier: input.tier ?? 'standard',
    currency: input.currency ?? 'USD', locale: input.locale ?? 'en-US', timezone: input.timezone ?? 'UTC',
    ...(input.company !== undefined ? { company: input.company } : {}),
    ...(input.vatNumber !== undefined ? { vatNumber: input.vatNumber } : {}),
    taxExempt: input.taxExempt ?? false,
    ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth } : {}),
    ...(input.gender !== undefined ? { gender: input.gender } : {}),
    acceptsMarketing: input.acceptsMarketing ?? false,
    marketingChannels: [...(input.marketingChannels ?? [])],
    addresses: [], notes: [], activity: [],
    tags: [...(input.tags ?? [])],
    totalOrders: 0, totalSpent: 0, avgOrderValue: 0,
    createdAt: now, updatedAt: now,
  }
  store.customers.set(id, customer)
  nextSequence(store)
  appendAudit(store, 'customers.customer_created', { id, email: customer.email })
  return customer
}

export function updateCustomer(store: CustomerStore, id: string, input: Partial<Omit<Customer, 'id' | 'email' | 'createdAt' | 'totalOrders' | 'totalSpent' | 'avgOrderValue'>>): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (input.firstName !== undefined) {
    if (typeof input.firstName !== 'string' || input.firstName.length > CUSTOMERS_CONFIG.maxFirstNameLength) throw new ValidationError(`First name must be ≤${CUSTOMERS_CONFIG.maxFirstNameLength} chars`, 'firstName')
    existing.firstName = input.firstName
  }
  if (input.lastName !== undefined) {
    if (typeof input.lastName !== 'string' || input.lastName.length > CUSTOMERS_CONFIG.maxLastNameLength) throw new ValidationError(`Last name must be ≤${CUSTOMERS_CONFIG.maxLastNameLength} chars`, 'lastName')
    existing.lastName = input.lastName
  }
  if (input.phone !== undefined) existing.phone = input.phone
  if (input.tier !== undefined && isValidTier(input.tier)) existing.tier = input.tier
  if (input.acceptsMarketing !== undefined) existing.acceptsMarketing = input.acceptsMarketing
  if (input.marketingChannels !== undefined) existing.marketingChannels = [...input.marketingChannels]
  if (input.tags !== undefined) {
    if (input.tags.length > CUSTOMERS_CONFIG.maxTagCount) throw new ValidationError(`Tags must be ≤${CUSTOMERS_CONFIG.maxTagCount}`, 'tags')
    existing.tags = [...input.tags]
  }
  if (input.locale !== undefined) existing.locale = input.locale
  if (input.timezone !== undefined) existing.timezone = input.timezone
  existing.updatedAt = nowIso()
  appendAudit(store, 'customers.customer_updated', { id })
  return existing
}

function transitionStatus(store: CustomerStore, id: string, to: Customer['status']): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (!isValidStatus(to)) throw new ValidationError('Invalid status', 'status')
  const allowed = CUSTOMERS_CONFIG.allowedStatusTransitions[existing.status]
  if (!allowed.includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const previous = existing.status
  existing.status = to
  existing.updatedAt = nowIso()
  appendAudit(store, 'customers.status_changed', { id, from: previous, to })
  return existing
}

export function activateCustomer(store: CustomerStore, id: string): Customer { return transitionStatus(store, id, 'active') }
export function deactivateCustomer(store: CustomerStore, id: string): Customer { return transitionStatus(store, id, 'inactive') }
export function blockCustomer(store: CustomerStore, id: string): Customer { return transitionStatus(store, id, 'blocked') }

export function upgradeTier(store: CustomerStore, id: string, tier: Customer['tier']): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (!isValidTier(tier)) throw new ValidationError('Invalid tier', 'tier')
  const previous = existing.tier
  existing.tier = tier
  existing.updatedAt = nowIso()
  appendAudit(store, 'customers.tier_changed', { id, from: previous, to: tier })
  return existing
}

export function addAddress(store: CustomerStore, id: string, address: Omit<CustomerAddress, 'id'>): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (existing.addresses.length >= CUSTOMERS_CONFIG.maxAddressCount) throw new ValidationError(`Max ${CUSTOMERS_CONFIG.maxAddressCount} addresses`, 'addresses')
  if (!address.fullName) throw new ValidationError('Full name is required', 'fullName')
  if (!address.line1) throw new ValidationError('Line 1 is required', 'line1')
  if (!address.city) throw new ValidationError('City is required', 'city')
  if (!address.postalCode) throw new ValidationError('Postal code is required', 'postalCode')
  if (!address.country) throw new ValidationError('Country is required', 'country')
  const newAddress: CustomerAddress = { id: generateId('adr'), ...address, isDefault: existing.addresses.length === 0 || address.isDefault }
  existing.addresses = [...existing.addresses, newAddress]
  if (newAddress.isDefault) {
    existing.defaultAddressId = newAddress.id
    existing.addresses = existing.addresses.map((a) => ({ ...a, isDefault: a.id === newAddress.id }))
  }
  existing.updatedAt = nowIso()
  recordActivity(store, id, 'address_added', `Address '${newAddress.label || newAddress.line1}' added`, {})
  return existing
}

export function removeAddress(store: CustomerStore, id: string, addressId: string): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  const before = existing.addresses.length
  existing.addresses = existing.addresses.filter((a) => a.id !== addressId)
  if (existing.addresses.length === before) throw new NotFoundError('Address', addressId)
  if (existing.defaultAddressId === addressId) {
    const firstId = existing.addresses[0]?.id
    if (firstId !== undefined) existing.defaultAddressId = firstId
  }
  existing.updatedAt = nowIso()
  return existing
}

export function addNote(store: CustomerStore, id: string, body: string, authorId: string, authorName: string, pinned: boolean = false): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (!body || body.length > CUSTOMERS_CONFIG.maxNoteLength) throw new ValidationError(`Note must be 1-${CUSTOMERS_CONFIG.maxNoteLength} chars`, 'body')
  if (existing.notes.length >= CUSTOMERS_CONFIG.maxNoteCount) existing.notes = existing.notes.slice(1)
  const note: CustomerNote = { id: generateId('not'), customerId: id, authorId, authorName, body, pinned, createdAt: nowIso() }
  existing.notes = [...existing.notes, note]
  existing.updatedAt = nowIso()
  return existing
}

export function deleteNote(store: CustomerStore, id: string, noteId: string): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  const before = existing.notes.length
  existing.notes = existing.notes.filter((n) => n.id !== noteId)
  if (existing.notes.length === before) throw new NotFoundError('Note', noteId)
  existing.updatedAt = nowIso()
  return existing
}

export function recordActivity(store: CustomerStore, id: string, type: Customer['activity'][number]['type'], description: string, metadata: Record<string, string | number | boolean | null> = {}): Customer {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (!isValidActivityType(type)) throw new ValidationError('Invalid activity type', 'type')
  const ev = { id: generateId('act'), customerId: id, type, description, occurredAt: nowIso(), metadata: { ...metadata } }
  existing.activity = [...existing.activity, ev]
  if (existing.activity.length > CUSTOMERS_CONFIG.maxActivityCount) existing.activity = existing.activity.slice(-CUSTOMERS_CONFIG.maxActivityCount)
  if (type === 'order_placed') {
    existing.totalOrders += 1
    if (typeof metadata['total'] === 'number') {
      existing.totalSpent = Math.round((existing.totalSpent + metadata['total']) * 100) / 100
      existing.avgOrderValue = existing.totalOrders > 0 ? Math.round((existing.totalSpent / existing.totalOrders) * 100) / 100 : 0
      existing.lastOrderAt = ev.occurredAt
    }
  }
  if (type === 'login') existing.lastLoginAt = ev.occurredAt
  existing.updatedAt = nowIso()
  return existing
}

export function deleteCustomer(store: CustomerStore, id: string): void {
  const existing = getCustomerById(store, id)
  if (!existing) throw new NotFoundError('Customer', id)
  if (existing.totalOrders > 0) throw new ConflictError('Customer has orders and cannot be deleted', 'totalOrders')
  store.customers.delete(id)
  appendAudit(store, 'customers.customer_deleted', { id, email: existing.email })
}

export function getCustomerStats(store: CustomerStore) {
  const customers = listAllCustomers(store)
  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0)
  const avgLifetimeValue = customers.length > 0 ? totalRevenue / customers.length : 0
  const byStatus = CUSTOMERS_CONFIG.statuses.reduce<Record<string, number>>((acc, s) => { acc[s] = customers.filter((c) => c.status === s).length; return acc }, {})
  const byTier = CUSTOMERS_CONFIG.tiers.reduce<Record<string, number>>((acc, t) => { acc[t] = customers.filter((c) => c.tier === t).length; return acc }, {})
  return {
    totalCustomers: customers.length,
    activeCount: byStatus['active'] ?? 0,
    inactiveCount: byStatus['inactive'] ?? 0,
    blockedCount: byStatus['blocked'] ?? 0,
    pendingCount: byStatus['pending'] ?? 0,
    byStatus, byTier,
    totalRevenue,
    avgLifetimeValue,
    marketingOptInCount: customers.filter((c) => c.acceptsMarketing).length,
  }
}
