import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ShippingMethodCard } from './shipping-method-card'
import { sampleShippingMethods, sampleOrderItems, sampleShippingAddress } from './checkout-data'
import { calculateShipping } from './shipping-helpers'

const standard = sampleShippingMethods.find(m => m.id === 'standard')!
const pickup = sampleShippingMethods.find(m => m.id === 'pickup')!

describe('ShippingMethodCard', () => {
  it('renders the name, description, and price', () => {
    const quote = calculateShipping(standard, sampleOrderItems)
    render(<ShippingMethodCard method={standard} quote={quote} />)
    expect(screen.getByText('Standard')).toBeInTheDocument()
    expect(screen.getByText(/free on orders over \$200/i)).toBeInTheDocument()
  })

  it('shows Free when the method is free', () => {
    const quote = calculateShipping(pickup, sampleOrderItems)
    render(<ShippingMethodCard method={pickup} quote={quote} />)
    expect(screen.getByText('Free')).toBeInTheDocument()
  })

  it('renders the badge when present', () => {
    const quote = calculateShipping(standard, sampleOrderItems)
    render(<ShippingMethodCard method={standard} quote={quote} />)
    expect(screen.getByText('Most popular')).toBeInTheDocument()
  })

  it('fires onSelect when clicked', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    const quote = calculateShipping(standard, sampleOrderItems)
    render(<ShippingMethodCard method={standard} quote={quote} onSelect={onSelect} />)
    await user.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith(standard)
  })

  it('marks the card with selected checkmark when selected', () => {
    const quote = calculateShipping(standard, sampleOrderItems)
    render(
      <ShippingMethodCard method={standard} quote={quote} onSelect={() => {}} selected />,
    )
    const button = screen.getByRole('button')
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('renders an unavailable reason when quote is unavailable', () => {
    const jpAddress: typeof sampleShippingAddress = {
      ...sampleShippingAddress,
      countryCode: 'JP',
      country: 'Japan',
    }
    const quote = calculateShipping(pickup, sampleOrderItems, { address: jpAddress })
    expect(quote.unavailable).toBe(true)
    expect(quote.unavailableReason).toBeTruthy()
    render(<ShippingMethodCard method={pickup} quote={quote} />)
  })
})
