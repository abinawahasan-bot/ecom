import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TaxDisplay } from './tax-display'
import type { TaxBreakdown } from './checkout-types'

const breakdown: TaxBreakdown = {
  lines: [
    { label: 'NY State', rate: 8.875, amount: 74.83, currency: 'USD', inclusive: false },
  ],
  total: 74.83,
  currency: 'USD',
}

describe('TaxDisplay', () => {
  it('renders the tax label and formatted amount', () => {
    render(<TaxDisplay breakdown={breakdown} />)
    expect(screen.getByText('Tax')).toBeInTheDocument()
    expect(screen.getByText('$74.83')).toBeInTheDocument()
  })

  it('shows the inclusive marker when inclusive is true', () => {
    render(<TaxDisplay breakdown={breakdown} inclusive />)
    expect(screen.getByText('(incl.)')).toBeInTheDocument()
  })

  it('renders the line details when showDetails is true', () => {
    render(<TaxDisplay breakdown={breakdown} showDetails />)
    expect(screen.getByText(/NY State/)).toBeInTheDocument()
  })

  it('uses a custom label', () => {
    render(<TaxDisplay breakdown={breakdown} label="Sales tax" />)
    expect(screen.getByText('Sales tax')).toBeInTheDocument()
  })

  it('renders inline mode without labels', () => {
    render(<TaxDisplay breakdown={breakdown} inline />)
    expect(screen.getByText('$74.83')).toBeInTheDocument()
  })
})
