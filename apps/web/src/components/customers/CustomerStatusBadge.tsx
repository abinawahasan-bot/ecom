'use client'
import { customerStatusToneMap, customerTierToneMap } from './customers-ui-helpers'
import type { CustomerStatus, CustomerTier } from '@/lib/customers/customers-types'

function badgeStyle(tone: string) {
  const map: Record<string, { bg: string; fg: string }> = {
    success: { bg: '#dcfce7', fg: '#166534' },
    warning: { bg: '#fef3c7', fg: '#92400e' },
    danger: { bg: '#fee2e2', fg: '#991b1b' },
    primary: { bg: '#dbeafe', fg: '#1e40af' },
    neutral: { bg: '#e5e7eb', fg: '#374151' },
  }
  const v = map[tone] ?? map['neutral']!
  return { background: v.bg, color: v.fg, padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, display: 'inline-block' } as const
}

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  return <span data-testid="customer-status-badge" data-tone={customerStatusToneMap[status]} style={badgeStyle(customerStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
}

export function CustomerTierBadge({ tier }: { tier: CustomerTier }) {
  return <span data-testid="customer-tier-badge" data-tone={customerTierToneMap[tier]} style={badgeStyle(customerTierToneMap[tier])}>{tier.charAt(0).toUpperCase() + tier.slice(1)}</span>
}
