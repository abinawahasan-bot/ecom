import type { Customer, CustomerStore } from './customers-types'

export function createCustomersStore(): CustomerStore { return { customers: new Map(), sequence: 0, auditLog: [] } }
export function getCustomerById(store: CustomerStore, id: string): Customer | undefined { return store.customers.get(id) }
export function getCustomerByEmail(store: CustomerStore, email: string): Customer | undefined { const e = email.toLowerCase(); for (const c of store.customers.values()) if (c.email.toLowerCase() === e) return c; return undefined }
export function listAllCustomers(store: CustomerStore): Customer[] { return Array.from(store.customers.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }
export function listCustomersByStatus(store: CustomerStore, status: string): Customer[] { return listAllCustomers(store).filter((c) => c.status === status) }
export function listCustomersByTier(store: CustomerStore, tier: string): Customer[] { return listAllCustomers(store).filter((c) => c.tier === tier) }
export function listCustomersByTag(store: CustomerStore, tag: string): Customer[] { return listAllCustomers(store).filter((c) => c.tags.includes(tag)) }
export function nextSequence(store: CustomerStore): number { store.sequence += 1; return store.sequence }
export function appendAudit(store: CustomerStore, action: string, payload: Record<string, string | number | boolean | undefined>): void { store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, action, payload, occurredAt: new Date().toISOString() }) }
