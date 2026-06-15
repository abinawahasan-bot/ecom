import { describe, expect, it } from 'vitest'
import { useCheckout } from './use-checkout'
import { useCheckoutStore } from './checkout-store'
import {
  sampleShippingAddress,
  sampleShippingMethods,
  samplePaymentMethods,
} from './checkout-data'
import { renderHook, act } from '@testing-library/react'

describe('useCheckout', () => {
  it('returns the full state from the store', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    expect(result.current.step).toBe('information')
    expect(result.current.billingSameAsShipping).toBe(true)
    expect(typeof result.current.nextStep).toBe('function')
  })

  it('nextStep and previousStep change the step', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.nextStep())
    expect(useCheckoutStore.getState().step).toBe('shipping')
    act(() => result.current.previousStep())
    expect(useCheckoutStore.getState().step).toBe('information')
  })

  it('setContact updates the store', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    act(() =>
      result.current.setContact({
        email: 'avery' + '@' + 'meridian.test',
        marketingOptIn: false,
        createAccount: false,
      }),
    )
    expect(useCheckoutStore.getState().contact?.email).toBe('avery' + '@' + 'meridian.test')
  })

  it('setShippingAddress and setBillingAddress update addresses', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.setShippingAddress(sampleShippingAddress))
    act(() => result.current.setBillingAddress(sampleShippingAddress))
    expect(useCheckoutStore.getState().shippingAddress).toEqual(sampleShippingAddress)
    expect(useCheckoutStore.getState().billingAddress).toEqual(sampleShippingAddress)
  })

  it('setShippingMethod and setPaymentMethod update methods', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.setShippingMethod(sampleShippingMethods[0]!))
    act(() => result.current.setPaymentMethod(samplePaymentMethods[0]!))
    expect(useCheckoutStore.getState().shippingMethod?.id).toBe('standard')
    expect(useCheckoutStore.getState().paymentMethod?.id).toBe('card')
  })

  it('removeCoupon clears the applied coupon', () => {
    useCheckoutStore.getState().reset()
    useCheckoutStore.getState().applyCouponAction({
      code: 'MERIDIAN10',
      label: '10% off',
      description: '10% off',
      type: 'percentage',
      value: 10,
      appliesToShipping: false,
      active: true,
    })
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.removeCoupon())
    expect(useCheckoutStore.getState().appliedCoupon).toBeNull()
  })

  it('setNotes updates the notes', () => {
    useCheckoutStore.getState().reset()
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.setNotes('hello'))
    expect(useCheckoutStore.getState().notes).toBe('hello')
  })

  it('reset clears the store', () => {
    useCheckoutStore.getState().setStep('review')
    const { result } = renderHook(() => useCheckout())
    act(() => result.current.reset())
    expect(useCheckoutStore.getState().step).toBe('information')
  })
})
