import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PaymentStatusView } from './payment-status'

describe('PaymentStatusView', () => {
  it('renders succeeded status', () => {
    render(<PaymentStatusView status="succeeded" amount={100} currency="USD" message="Done" />)
    expect(screen.getByTestId('payment-status')).toBeInTheDocument()
    expect(screen.getByTestId('payment-status').getAttribute('data-status')).toBe('succeeded')
    expect(screen.getByTestId('payment-status-label').textContent).toContain('Succeeded')
    expect(screen.getByTestId('payment-status-message').textContent).toContain('Done')
  })

  it('renders failed status with error', () => {
    render(<PaymentStatusView status="failed" amount={100} currency="USD" lastError={{ code: 'card_declined', message: 'Declined' }} />)
    expect(screen.getByTestId('payment-status-error').textContent).toContain('Declined')
  })

  it('renders processing status', () => {
    render(<PaymentStatusView status="processing" />)
    expect(screen.getByTestId('payment-status').getAttribute('data-status')).toBe('processing')
    expect(screen.getByTestId('payment-status-label').textContent).toContain('Processing')
  })

  it('renders expired status', () => {
    render(<PaymentStatusView status="expired" />)
    expect(screen.getByTestId('payment-status').getAttribute('data-status')).toBe('expired')
  })

  it('renders cancelled status', () => {
    render(<PaymentStatusView status="cancelled" />)
    expect(screen.getByTestId('payment-status').getAttribute('data-status')).toBe('cancelled')
  })

  it('renders partial refund', () => {
    render(<PaymentStatusView status="partially_refunded" />)
    expect(screen.getByTestId('payment-status-label').textContent).toContain('Partially')
  })

  it('renders refund status', () => {
    render(<PaymentStatusView status="refunded" />)
    expect(screen.getByTestId('payment-status-label').textContent).toContain('Refunded')
  })

  it('renders requires_action status', () => {
    render(<PaymentStatusView status="requires_action" />)
    expect(screen.getByTestId('payment-status-label').textContent).toContain('Action required')
  })

  it('renders amount when provided', () => {
    render(<PaymentStatusView status="succeeded" amount={150.5} currency="USD" />)
    expect(screen.getByTestId('payment-status-amount').textContent).toContain('150.50')
  })

  it('shows retry and cancel buttons', () => {
    const onRetry = vi.fn()
    const onCancel = vi.fn()
    render(<PaymentStatusView status="failed" onRetry={onRetry} onCancel={onCancel} />)
    const retry = screen.getByTestId('payment-status-retry')
    const cancel = screen.getByTestId('payment-status-cancel')
    fireEvent.click(retry)
    fireEvent.click(cancel)
    expect(onRetry).toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalled()
  })

  it('omits action buttons when not provided', () => {
    render(<PaymentStatusView status="succeeded" />)
    expect(screen.queryByTestId('payment-status-retry')).toBeNull()
    expect(screen.queryByTestId('payment-status-cancel')).toBeNull()
  })
})
