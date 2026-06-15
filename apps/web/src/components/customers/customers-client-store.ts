'use client'
import { create } from 'zustand'
import { createCustomersStore } from '@/lib/customers/customers-store'
import { activateCustomer, addAddress, addNote, blockCustomer, createCustomer, deactivateCustomer, deleteCustomer, deleteNote, getCustomerStats, recordActivity, removeAddress, updateCustomer, upgradeTier } from '@/lib/customers/customers-service'
import { filterCustomersByQuery, sortCustomersByField } from './customers-ui-helpers'
import type { Customer, CustomerAddress, CustomerStatus, CustomerStore, CustomerTier } from '@/lib/customers/customers-types'

export interface CustomerView {
  id: string
  email: string
  firstName: string
  lastName: string
  status: CustomerStatus
  tier: CustomerTier
  currency: string
  totalOrders: number
  totalSpent: number
  addressCount: number
  noteCount: number
  createdAt: string
  tags: string[]
}

export interface CustomerState {
  query: string
  statusFilter: CustomerStatus | 'all'
  tierFilter: CustomerTier | 'all'
  sortField: 'name' | 'email' | 'createdAt' | 'totalSpent' | 'totalOrders'
  sortDir: 'asc' | 'desc'
  selectedId: string | null
  isCreateOpen: boolean
  isNoteDialogOpen: boolean
  isAddressDialogOpen: boolean
  isActivityDialogOpen: boolean
  isAddressPanelOpen: boolean
  errorMessage: string | null
  successMessage: string | null
}

export interface CustomerActions {
  setQuery: (q: string) => void
  setStatusFilter: (s: CustomerStatus | 'all') => void
  setTierFilter: (t: CustomerTier | 'all') => void
  setSortField: (f: CustomerState['sortField']) => void
  setSortDir: (d: 'asc' | 'desc') => void
  select: (id: string | null) => void
  openCreate: () => void
  closeCreate: () => void
  openNote: () => void
  closeNote: () => void
  openAddress: () => void
  closeAddress: () => void
  openActivity: () => void
  closeActivity: () => void
  openAddressPanel: () => void
  closeAddressPanel: () => void
  setError: (m: string | null) => void
  setSuccess: (m: string | null) => void
  reset: () => void
}

export type CustomerStoreShape = CustomerStore & { _view: Map<string, CustomerView> }

function toView(c: Customer): CustomerView {
  return {
    id: c.id, email: c.email, firstName: c.firstName, lastName: c.lastName,
    status: c.status, tier: c.tier, currency: c.currency, totalOrders: c.totalOrders, totalSpent: c.totalSpent,
    addressCount: c.addresses.length, noteCount: c.notes.length, createdAt: c.createdAt, tags: [...c.tags],
  }
}

function rebuildViews(store: CustomerStoreShape): void {
  store._view.clear()
  for (const c of store.customers.values()) store._view.set(c.id, toView(c))
}

export interface CustomerClientStore {
  getState: () => CustomerState & CustomerActions
  setState: (partial: Partial<CustomerState>) => void
  subscribe: (listener: (s: CustomerState & CustomerActions, prev: CustomerState & CustomerActions) => void) => () => void
  store: CustomerStoreShape
}

export const createCustomerClientStore = (): CustomerClientStore => {
  const z = create<CustomerState & CustomerActions>((set) => ({
    query: '',
    statusFilter: 'all',
    tierFilter: 'all',
    sortField: 'createdAt',
    sortDir: 'desc',
    selectedId: null,
    isCreateOpen: false,
    isNoteDialogOpen: false,
    isAddressDialogOpen: false,
    isActivityDialogOpen: false,
    isAddressPanelOpen: false,
    errorMessage: null,
    successMessage: null,
    setQuery: (query) => set({ query }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setTierFilter: (tierFilter) => set({ tierFilter }),
    setSortField: (sortField) => set({ sortField }),
    setSortDir: (sortDir) => set({ sortDir }),
    select: (selectedId) => set({ selectedId }),
    openCreate: () => set({ isCreateOpen: true }),
    closeCreate: () => set({ isCreateOpen: false }),
    openNote: () => set({ isNoteDialogOpen: true }),
    closeNote: () => set({ isNoteDialogOpen: false }),
    openAddress: () => set({ isAddressDialogOpen: true }),
    closeAddress: () => set({ isAddressDialogOpen: false }),
    openActivity: () => set({ isActivityDialogOpen: true }),
    closeActivity: () => set({ isActivityDialogOpen: false }),
    openAddressPanel: () => set({ isAddressPanelOpen: true }),
    closeAddressPanel: () => set({ isAddressPanelOpen: false }),
    setError: (errorMessage) => set({ errorMessage }),
    setSuccess: (successMessage) => set({ successMessage }),
    reset: () => set({ query: '', statusFilter: 'all', tierFilter: 'all', sortField: 'createdAt', sortDir: 'desc', selectedId: null, isCreateOpen: false, isNoteDialogOpen: false, isAddressDialogOpen: false, isActivityDialogOpen: false, isAddressPanelOpen: false, errorMessage: null, successMessage: null }),
  }))

  const store: CustomerStoreShape = { ...createCustomersStore(), _view: new Map() }

  const client: CustomerClientStore = {
    getState: () => z.getState(),
    setState: (partial) => z.setState(partial as never),
    subscribe: (listener) => z.subscribe(listener as never),
    store,
  }
  return client
}

export function listCustomerViews(client: CustomerClientStore): CustomerView[] {
  const s = client.getState()
  rebuildViews(client.store)
  let items = Array.from(client.store._view.values())
  if (s.statusFilter !== 'all') items = items.filter((c) => c.status === s.statusFilter)
  if (s.tierFilter !== 'all') items = items.filter((c) => c.tier === s.tierFilter)
  items = filterCustomersByQuery(items as unknown as Customer[], s.query) as unknown as CustomerView[]
  items = sortCustomersByField(items as unknown as Customer[], s.sortField, s.sortDir) as unknown as CustomerView[]
  return items
}

export function getCustomerStatsView(client: CustomerClientStore): { total: number; byStatus: Record<CustomerStatus, number>; byTier: Record<CustomerTier, number>; totalRevenue: number; averageLifetimeValue: number } {
  const stats = getCustomerStats(client.store)
  return {
    total: stats.totalCustomers,
    byStatus: { active: stats.byStatus['active'] ?? 0, inactive: stats.byStatus['inactive'] ?? 0, blocked: stats.byStatus['blocked'] ?? 0, pending: stats.byStatus['pending'] ?? 0 },
    byTier: { standard: stats.byTier['standard'] ?? 0, silver: stats.byTier['silver'] ?? 0, gold: stats.byTier['gold'] ?? 0, platinum: stats.byTier['platinum'] ?? 0, vip: stats.byTier['vip'] ?? 0 },
    totalRevenue: stats.totalRevenue,
    averageLifetimeValue: stats.avgLifetimeValue,
  }
}

export function getCustomerDetailView(client: CustomerClientStore, id: string): Customer | null {
  const c = client.store.customers.get(id)
  if (!c) return null
  return { ...c, addresses: c.addresses.map((a) => ({ ...a })), notes: c.notes.map((n) => ({ ...n })), activity: c.activity.map((a) => ({ ...a, metadata: { ...a.metadata } })), tags: [...c.tags], marketingChannels: [...c.marketingChannels] }
}

export function createCustomerAction(client: CustomerClientStore, input: Parameters<typeof createCustomer>[1]): Customer {
  const c = createCustomer(client.store, input)
  client.store._view.set(c.id, toView(c))
  return c
}

export function updateCustomerAction(client: CustomerClientStore, id: string, patch: Parameters<typeof updateCustomer>[2]): Customer {
  const c = updateCustomer(client.store, id, patch)
  client.store._view.set(c.id, toView(c))
  return c
}

export function activateCustomerAction(client: CustomerClientStore, id: string): Customer { const c = activateCustomer(client.store, id); client.store._view.set(c.id, toView(c)); return c }
export function deactivateCustomerAction(client: CustomerClientStore, id: string): Customer { const c = deactivateCustomer(client.store, id); client.store._view.set(c.id, toView(c)); return c }
export function blockCustomerAction(client: CustomerClientStore, id: string): Customer { const c = blockCustomer(client.store, id); client.store._view.set(c.id, toView(c)); return c }
export function upgradeTierAction(client: CustomerClientStore, id: string, tier: CustomerTier): Customer { const c = upgradeTier(client.store, id, tier); client.store._view.set(c.id, toView(c)); return c }

export function addAddressAction(client: CustomerClientStore, id: string, address: Omit<CustomerAddress, 'id'>): Customer { const c = addAddress(client.store, id, address); client.store._view.set(c.id, toView(c)); return c }
export function removeAddressAction(client: CustomerClientStore, id: string, addressId: string): Customer { const c = removeAddress(client.store, id, addressId); client.store._view.set(c.id, toView(c)); return c }
export function addNoteAction(client: CustomerClientStore, id: string, body: string, authorId: string, authorName: string, pinned: boolean = false): Customer { const c = addNote(client.store, id, body, authorId, authorName, pinned); client.store._view.set(c.id, toView(c)); return c }
export function deleteNoteAction(client: CustomerClientStore, id: string, noteId: string): Customer { const c = deleteNote(client.store, id, noteId); client.store._view.set(c.id, toView(c)); return c }
export function recordActivityAction(client: CustomerClientStore, id: string, type: string, description: string, metadata: Record<string, string | number | boolean | null> = {}): Customer { const c = recordActivity(client.store, id, type as Customer['activity'][number]['type'], description, metadata); client.store._view.set(c.id, toView(c)); return c }
export function deleteCustomerAction(client: CustomerClientStore, id: string): void { deleteCustomer(client.store, id); client.store._view.delete(id) }
