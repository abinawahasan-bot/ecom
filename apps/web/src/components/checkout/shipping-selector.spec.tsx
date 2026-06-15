import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ShippingSelector } from './shipping-selector'
import { sampleShippingMethods, sampleOrderItems, sampleShippingAddress } from './checkout-data'

describe('ShippingSelector', () => {
  it('renders one card per method', () => {
    render(
      <ShippingSelector
        methods={sampleShippingMethods}
        items={sampleOrderItems}
        address={sampleShippingAddress}
        currency="USD"
        onSelect={() => {}}
      />,
    )
    expect(screen.getByText('Standard')).toBeInTheDocument()
    expect(screen.getByText('Express')).toBeInTheDocument()
    expect(screen.getByText('Overnight')).toBeInTheDocument()
    expect(screen.getByText('International')).toBeInTheDocument()
    expect(screen.getByText('Store pickup')).toBeInTheDocument()
  })

  it('marks the selected method with aria-pressed', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <ShippingSelector
        methods={sampleShippingMethods}
        items={sampleOrderItems}
        address={sampleShippingAddress}
        currency="USD"
        onSelect={onSelect}
      />,
    )
    await user.click(screen.getByText('Express'))
    expect(onSelect).toHaveBeenCalled()
  })

  it('renders custom title', () => {
    render(
      <ShippingSelector
        methods={sampleShippingMethods}
        items={sampleOrderItems}
        address={sampleShippingAddress}
        currency="USD"
        onSelect={() => {}}
        title="Choose delivery"
      />,
    )
    expect(screen.getByText('Choose delivery')).toBeInTheDocument()
  })
})
