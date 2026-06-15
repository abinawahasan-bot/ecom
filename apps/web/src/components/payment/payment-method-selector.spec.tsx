import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PaymentMethodSelector } from './payment-method-selector'
import { SAMPLE_PAYMENT_METHODS } from './payment-sample-data'
import { usePaymentStore } from './payment-store'

const METHODS = SAMPLE_PAYMENT_METHODS.map((m) => ({ ...m, availableCountries: [...m.availableCountries] }))

describe('PaymentMethodSelector', () => {
  it('renders grouped methods by provider', () => {
    render(<PaymentMethodSelector methods={METHODS} groupByProvider />)
    expect(screen.getByTestId('payment-method-selector')).toBeInTheDocument()
    expect(screen.getByTestId('payment-group-stripe')).toBeInTheDocument()
    expect(screen.getByTestId('payment-group-midtrans')).toBeInTheDocument()
  })

  it('renders ungrouped when groupByProvider is false', () => {
    render(<PaymentMethodSelector methods={METHODS} groupByProvider={false} />)
    expect(screen.getByTestId('payment-method-selector')).toBeInTheDocument()
  })

  it('selects a method on click', () => {
    render(<PaymentMethodSelector methods={METHODS} groupByProvider={false} />)
    const card = screen.getByTestId(`payment-method-card-${METHODS[0]!.id}`)
    fireEvent.click(card)
    expect(usePaymentStore.getState().selectedMethodId).toBe(METHODS[0]!.id)
  })

  it('notifies onChange when a method is selected', () => {
    const onChange = vi.fn()
    render(<PaymentMethodSelector methods={METHODS} groupByProvider={false} onChange={onChange} />)
    const card = screen.getByTestId(`payment-method-card-${METHODS[0]!.id}`)
    fireEvent.click(card)
    expect(onChange).toHaveBeenCalledWith(METHODS[0]!.id)
  })

  it('does not allow selection when disabled', () => {
    const onChange = vi.fn()
    render(<PaymentMethodSelector methods={METHODS} groupByProvider={false} onChange={onChange} disabled />)
    const card = screen.getByTestId(`payment-method-card-${METHODS[0]!.id}`)
    fireEvent.click(card)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('disables individual methods that are not enabled', () => {
    const methods = METHODS.map((m, i) => i === 0 ? { ...m, enabled: false } : m)
    render(<PaymentMethodSelector methods={methods} groupByProvider={false} />)
    const card = screen.getByTestId(`payment-method-card-${methods[0]!.id}`) as HTMLButtonElement
    expect(card.disabled).toBe(true)
  })

  it('uses defaultSelectedId', () => {
    render(<PaymentMethodSelector methods={METHODS} groupByProvider={false} defaultSelectedId={METHODS[1]!.id} />)
    expect(usePaymentStore.getState().selectedMethodId).toBe(METHODS[1]!.id)
  })
})

import { vi } from 'vitest'
