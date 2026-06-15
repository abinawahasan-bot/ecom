'use client'
import { useMemo } from 'react'
import { formatCustomerCurrency, getCustomerLifetimeValueTier } from './customers-ui-helpers'

export function CustomerLifetimeValue({ totalSpent, currency }: { totalSpent: number; currency: string }) {
  const tier = useMemo(() => getCustomerLifetimeValueTier({ totalSpent }), [totalSpent])
  return <span data-tier={tier} data-testid="cltv">{formatCustomerCurrency(totalSpent, currency)}</span>
}
