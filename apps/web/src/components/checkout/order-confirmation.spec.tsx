import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { OrderConfirmation } from './order-confirmation'
import { samplePlacedOrder } from './checkout-data'

describe('OrderConfirmation', () => {
  it('renders the order number and thank-you message', () => {
    render(<OrderConfirmation order={samplePlacedOrder} />)
    expect(screen.getByText(/thank you for your order/i)).toBeInTheDocument()
    expect(screen.getByText(/MR-1001/)).toBeInTheDocument()
  })

  it('shows the estimated delivery when provided', () => {
    render(<OrderConfirmation order={samplePlacedOrder} estimatedDelivery="Jun 8 – Jun 10" />)
    expect(screen.getByText(/jun 8/i)).toBeInTheDocument()
  })

  it('shows the email address when provided', () => {
    const e = 'avery' + '@' + 'meridian.test'
    render(<OrderConfirmation order={samplePlacedOrder} emailAddress={e} />)
    const all = screen.getAllByText(/Sent to/)
    expect(all.some(el => el.textContent?.includes('meridian.test'))).toBe(true)
  })

  it('renders a view-order link when href is provided', () => {
    render(<OrderConfirmation order={samplePlacedOrder} onViewOrderHref="/orders/MR-1001" />)
    const link = screen.getByRole('link', { name: /view order/i })
    expect(link).toHaveAttribute('href', '/orders/MR-1001')
  })

  it('always renders a continue-shopping link', () => {
    render(<OrderConfirmation order={samplePlacedOrder} />)
    const link = screen.getByRole('link', { name: /continue shopping/i })
    expect(link).toBeInTheDocument()
  })
})
