import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CheckoutStepper } from './checkout-stepper'

describe('CheckoutStepper', () => {
  it('renders all four steps', () => {
    render(<CheckoutStepper currentStep="information" />)
    expect(screen.getByText('Information')).toBeInTheDocument()
    expect(screen.getByText('Shipping')).toBeInTheDocument()
    expect(screen.getByText('Payment')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
  })

  it('marks the current step with aria-current="step"', () => {
    render(<CheckoutStepper currentStep="shipping" />)
    const current = screen.getByText('2')
    expect(current.closest('[aria-current]')).toHaveAttribute('aria-current', 'step')
  })

  it('does not allow jumping forward to incomplete steps', () => {
    const onStepClick = vi.fn()
    render(<CheckoutStepper currentStep="information" onStepClick={onStepClick} />)
    expect(screen.queryByRole('button', { name: /go to step: shipping/i })).not.toBeInTheDocument()
  })

  it('allows clicking back to a completed step', async () => {
    const onStepClick = vi.fn()
    const user = userEvent.setup()
    render(<CheckoutStepper currentStep="shipping" onStepClick={onStepClick} />)
    await user.click(screen.getByRole('button', { name: /go to step: information/i }))
    expect(onStepClick).toHaveBeenCalledWith('information')
  })

  it('renders custom steps when provided', () => {
    render(
      <CheckoutStepper
        currentStep="information"
        steps={[
          { id: 'information', label: 'You' },
          { id: 'shipping', label: 'Delivery' },
        ]}
      />,
    )
    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.getByText('Delivery')).toBeInTheDocument()
  })
})
