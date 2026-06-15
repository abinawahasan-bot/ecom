import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PaymentTermsCheckbox, PaymentNotesField, PaymentMethodDetails } from './payment-form-fields'
import { usePaymentStore } from './payment-store'
import type { PaymentMethodOption } from './payment-types'

const METHOD: PaymentMethodOption = {
  id: 'pm_stripe_card_visa',
  provider: 'stripe',
  kind: 'card',
  label: 'Credit Card',
  description: 'Visa',
  iconKey: 'card',
  feePercent: 2.9,
  feeFixed: 0.3,
  feeCurrency: 'USD',
  supportsRefunds: true,
  supportsPartialRefunds: true,
  minAmount: 1,
  maxAmount: 999_999,
  availableCountries: ['US'],
  enabled: true,
}

describe('PaymentTermsCheckbox', () => {
  beforeEach(() => {
    usePaymentStore.setState({ form: { ...usePaymentStore.getState().form, acceptTerms: false } })
  })

  it('renders unchecked', () => {
    render(<PaymentTermsCheckbox />)
    const cb = screen.getByTestId('payment-terms-checkbox') as HTMLInputElement
    expect(cb.checked).toBe(false)
  })

  it('toggles on click', () => {
    render(<PaymentTermsCheckbox />)
    const cb = screen.getByTestId('payment-terms-checkbox') as HTMLInputElement
    fireEvent.click(cb)
    expect(cb.checked).toBe(true)
  })
})

describe('PaymentNotesField', () => {
  it('renders and updates notes', () => {
    render(<PaymentNotesField />)
    const textarea = screen.getByTestId('payment-notes-field') as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: 'Please deliver after 5pm' } })
    expect(usePaymentStore.getState().form.notes).toContain('Please deliver')
  })

  it('limits input length', () => {
    render(<PaymentNotesField maxLength={10} />)
    const textarea = screen.getByTestId('payment-notes-field') as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: 'a'.repeat(50) } })
    expect(usePaymentStore.getState().form.notes.length).toBe(10)
  })
})

describe('PaymentMethodDetails', () => {
  it('renders method info', () => {
    render(<PaymentMethodDetails method={METHOD} />)
    expect(screen.getByTestId('payment-method-details')).toBeInTheDocument()
    expect(screen.getByText('Credit Card')).toBeInTheDocument()
  })
})
