import { z } from 'zod'
import { CUSTOMERS_CONFIG } from '@/lib/customers/customers-config'
import type { Customer, CustomerStatus, CustomerTier } from '@/lib/customers/customers-types'

export const customerStatusToneMap: Record<CustomerStatus, 'success' | 'warning' | 'neutral' | 'danger'> = {
  active: 'success',
  inactive: 'neutral',
  blocked: 'danger',
  pending: 'warning',
}

export const customerTierToneMap: Record<CustomerTier, 'success' | 'warning' | 'neutral' | 'primary' | 'danger'> = {
  standard: 'neutral',
  silver: 'neutral',
  gold: 'warning',
  platinum: 'primary',
  vip: 'success',
}

export function getCustomerInitials(c: Pick<Customer, 'firstName' | 'lastName'>): string {
  return `${c.firstName.charAt(0)}${c.lastName.charAt(0)}`.toUpperCase()
}

export function getCustomerDisplayName(c: Pick<Customer, 'firstName' | 'lastName'>): string {
  return `${c.firstName} ${c.lastName}`.trim()
}

export function getCustomerPrimaryAddress(c: Customer): { line1: string; city: string; country: string } | null {
  const def = c.addresses.find((a: { isDefault: boolean }) => a.isDefault) ?? c.addresses[0]
  if (!def) return null
  return { line1: def.line1, city: def.city, country: def.country }
}

export function getCustomerLifetimeValueTier(c: Pick<Customer, 'totalSpent'>): 'micro' | 'small' | 'mid' | 'high' | 'vip' {
  if (c.totalSpent >= 10000) return 'vip'
  if (c.totalSpent >= 5000) return 'high'
  if (c.totalSpent >= 1000) return 'mid'
  if (c.totalSpent >= 100) return 'small'
  return 'micro'
}

export function formatCustomerCurrency(amount: number, currency: string): string {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount) } catch { return `${currency} ${amount.toFixed(2)}` }
}

export function filterCustomersByQuery(items: Customer[], q: string): Customer[] {
  if (!q) return items
  const t = q.toLowerCase()
  return items.filter((c) =>
    c.email.toLowerCase().includes(t) || c.firstName.toLowerCase().includes(t) || c.lastName.toLowerCase().includes(t) ||     c.tags.some((tag: string) => tag.toLowerCase().includes(t))
  )
}

export function sortCustomersByField(items: Customer[], field: 'name' | 'email' | 'createdAt' | 'totalSpent' | 'totalOrders', dir: 'asc' | 'desc'): Customer[] {
  const factor = dir === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    if (field === 'name') return factor * `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
    if (field === 'email') return factor * a.email.localeCompare(b.email)
    if (field === 'createdAt') return factor * a.createdAt.localeCompare(b.createdAt)
    if (field === 'totalSpent') return factor * (a.totalSpent - b.totalSpent)
    return factor * (a.totalOrders - b.totalOrders)
  })
}

export const customerStatusSchema = z.enum(CUSTOMERS_CONFIG.statuses as [CustomerStatus, ...CustomerStatus[]])
export const customerTierSchema = z.enum(CUSTOMERS_CONFIG.tiers as [CustomerTier, ...CustomerTier[]])

export const customerCreateSchema = z.object({
  email: z.string().email('Invalid email'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  status: customerStatusSchema.optional(),
  tier: customerTierSchema.optional(),
  currency: z.string().length(3).optional(),
  locale: z.string().optional(),
  timezone: z.string().optional(),
  company: z.string().optional(),
  vatNumber: z.string().optional(),
  taxExempt: z.boolean().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  acceptsMarketing: z.boolean().optional(),
  marketingChannels: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

export const customerAddressSchema = z.object({
  label: z.string().min(1, 'Label is required'),
  fullName: z.string().min(1, 'Full name is required'),
  line1: z.string().min(1, 'Line 1 is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().min(2, 'Country is required'),
  phone: z.string().optional(),
  isDefault: z.boolean(),
})

export const customerNoteSchema = z.object({
  body: z.string().min(1, 'Note body is required'),
  authorId: z.string().min(1),
  authorName: z.string().min(1),
  pinned: z.boolean().optional(),
})

export const customerActivitySchema = z.object({
  type: z.string().min(1),
  description: z.string().min(1, 'Description is required'),
  metadata: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
})

export function buildCustomerEmpty(): Pick<Customer, 'email' | 'firstName' | 'lastName' | 'phone' | 'status' | 'tier' | 'currency' | 'locale' | 'timezone' | 'company' | 'vatNumber' | 'taxExempt' | 'acceptsMarketing' | 'marketingChannels' | 'tags'> {
  return { email: '', firstName: '', lastName: '', status: 'active', tier: 'standard', currency: 'USD', locale: 'en-US', timezone: 'UTC', taxExempt: false, acceptsMarketing: false, marketingChannels: [], tags: [], phone: '', company: '', vatNumber: '' }
}
