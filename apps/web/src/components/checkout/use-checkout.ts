'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { useCheckoutStore } from './checkout-store'
import type {
  Address,
  CheckoutStep,
  ContactInfo,
  Coupon,
  Order,
  PaymentMethod,
  ShippingMethod,
} from './checkout-types'

export interface UseCheckoutReturn {
  step: CheckoutStep
  contact: ContactInfo | null
  shippingAddress: Address | null
  billingAddress: Address | null
  billingSameAsShipping: boolean
  shippingMethod: ShippingMethod | null
  paymentMethod: PaymentMethod | null
  appliedCoupon: Coupon | null
  notes: string
  status: 'idle' | 'submitting' | 'error' | 'placed'
  lastOrder: Order | null
  hydrated: boolean
  setStep: (step: CheckoutStep) => void
  nextStep: () => void
  previousStep: () => void
  setContact: (contact: ContactInfo) => void
  setShippingAddress: (address: Address) => void
  setBillingAddress: (address: Address) => void
  setBillingSameAsShipping: (same: boolean) => void
  setShippingMethod: (method: ShippingMethod) => void
  setPaymentMethod: (method: PaymentMethod) => void
  applyCoupon: (coupon: Coupon) => void
  removeCoupon: () => void
  setNotes: (notes: string) => void
  placeOrder: (order: Order) => void
  setStatus: (status: 'idle' | 'submitting' | 'error' | 'placed') => void
  reset: () => void
}

export function useCheckout(): UseCheckoutReturn {
  const state = useSyncExternalStore(
    useCheckoutStore.subscribe,
    () => useCheckoutStore.getState(),
    () => useCheckoutStore.getState(),
  )

  const setStep = useCallback((s: CheckoutStep) => useCheckoutStore.getState().setStep(s), [])
  const nextStep = useCallback(() => useCheckoutStore.getState().nextStep(), [])
  const previousStep = useCallback(() => useCheckoutStore.getState().previousStep(), [])
  const setContact = useCallback((c: ContactInfo) => useCheckoutStore.getState().setContact(c), [])
  const setShippingAddress = useCallback((a: Address) => useCheckoutStore.getState().setShippingAddress(a), [])
  const setBillingAddress = useCallback((a: Address) => useCheckoutStore.getState().setBillingAddress(a), [])
  const setBillingSameAsShipping = useCallback(
    (same: boolean) => useCheckoutStore.getState().setBillingSameAsShipping(same),
    [],
  )
  const setShippingMethod = useCallback(
    (m: ShippingMethod) => useCheckoutStore.getState().setShippingMethod(m),
    [],
  )
  const setPaymentMethod = useCallback(
    (m: PaymentMethod) => useCheckoutStore.getState().setPaymentMethod(m),
    [],
  )
  const applyCoupon = useCallback((c: Coupon) => useCheckoutStore.getState().applyCouponAction(c), [])
  const removeCoupon = useCallback(() => useCheckoutStore.getState().removeCoupon(), [])
  const setNotes = useCallback((n: string) => useCheckoutStore.getState().setNotes(n), [])
  const placeOrder = useCallback((o: Order) => useCheckoutStore.getState().placeOrder(o), [])
  const setStatus = useCallback(
    (s: 'idle' | 'submitting' | 'error' | 'placed') => useCheckoutStore.getState().setStatus(s),
    [],
  )
  const reset = useCallback(() => useCheckoutStore.getState().reset(), [])

  return {
    step: state.step,
    contact: state.contact,
    shippingAddress: state.shippingAddress,
    billingAddress: state.billingAddress,
    billingSameAsShipping: state.billingSameAsShipping,
    shippingMethod: state.shippingMethod,
    paymentMethod: state.paymentMethod,
    appliedCoupon: state.appliedCoupon,
    notes: state.notes,
    status: state.status,
    lastOrder: state.lastOrder,
    hydrated: state.hydrated,
    setStep,
    nextStep,
    previousStep,
    setContact,
    setShippingAddress,
    setBillingAddress,
    setBillingSameAsShipping,
    setShippingMethod,
    setPaymentMethod,
    applyCoupon,
    removeCoupon,
    setNotes,
    placeOrder,
    setStatus,
    reset,
  }
}
