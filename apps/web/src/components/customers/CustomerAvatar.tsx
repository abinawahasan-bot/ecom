'use client'
import { getCustomerDisplayName, getCustomerInitials } from './customers-ui-helpers'
import type { Customer } from '@/lib/customers/customers-types'

export function CustomerAvatar({ customer, size = 'md' }: { customer: Pick<Customer, 'firstName' | 'lastName'>; size?: 'sm' | 'md' | 'lg' }) {
  const initials = getCustomerInitials(customer)
  const name = getCustomerDisplayName(customer)
  const dim = size === 'sm' ? 24 : size === 'lg' ? 48 : 32
  return (
    <span
      role="img"
      aria-label={name}
      data-size={size}
      data-testid="customer-avatar"
      style={{ width: dim, height: dim, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'var(--surface-2, #eee)', fontWeight: 600 }}
    >
      {initials}
    </span>
  )
}
