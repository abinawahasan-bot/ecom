'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  Address,
  CheckoutStep,
  ContactInfo,
  Coupon,
  Order,
  PaymentMethod,
  ShippingMethod,
} from './checkout-types'

export interface CheckoutState {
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
  applyCouponAction: (coupon: Coupon) => void
  removeCoupon: () => void
  setNotes: (notes: string) => void
  placeOrder: (order: Order) => void
  setStatus: (status: CheckoutState['status']) => void
  reset: () => void
  setHydrated: (hydrated: boolean) => void
}

const STORAGE_KEY = 'meridian.checkout.v1'

const STEP_ORDER: CheckoutStep[] = ['information', 'shipping', 'payment', 'review']

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set, get) => ({
      step: 'information',
      contact: null,
      shippingAddress: null,
      billingAddress: null,
      billingSameAsShipping: true,
      shippingMethod: null,
      paymentMethod: null,
      appliedCoupon: null,
      notes: '',
      status: 'idle',
      lastOrder: null,
      hydrated: false,

      setStep: step => set({ step }),
      nextStep: () => {
        const current = get().step
        const idx = STEP_ORDER.indexOf(current)
        if (idx < STEP_ORDER.length - 1) {
          const next = STEP_ORDER[idx + 1]
          if (next) set({ step: next })
        }
      },
      previousStep: () => {
        const current = get().step
        const idx = STEP_ORDER.indexOf(current)
        if (idx > 0) {
          const prev = STEP_ORDER[idx - 1]
          if (prev) set({ step: prev })
        }
      },
      setContact: contact => set({ contact }),
      setShippingAddress: address => set({ shippingAddress: address }),
      setBillingAddress: address => set({ billingAddress: address }),
      setBillingSameAsShipping: same => set({ billingSameAsShipping: same }),
      setShippingMethod: method => set({ shippingMethod: method }),
      setPaymentMethod: method => set({ paymentMethod: method }),
      applyCouponAction: coupon => set({ appliedCoupon: coupon }),
      removeCoupon: () => set({ appliedCoupon: null }),
      setNotes: notes => set({ notes }),
      placeOrder: order => set({ lastOrder: order, status: 'placed' }),
      setStatus: status => set({ status }),
      reset: () =>
        set({
          step: 'information',
          contact: null,
          shippingAddress: null,
          billingAddress: null,
          billingSameAsShipping: true,
          shippingMethod: null,
          paymentMethod: null,
          appliedCoupon: null,
          notes: '',
          status: 'idle',
          lastOrder: null,
        }),
      setHydrated: hydrated => set({ hydrated }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({
        contact: state.contact,
        shippingAddress: state.shippingAddress,
        billingAddress: state.billingAddress,
        billingSameAsShipping: state.billingSameAsShipping,
        shippingMethod: state.shippingMethod,
        paymentMethod: state.paymentMethod,
        appliedCoupon: state.appliedCoupon,
        notes: state.notes,
      }),
      onRehydrateStorage: () => state => {
        state?.setHydrated(true)
      },
      version: 1,
    },
  ),
)

export function getCheckoutStepIndex(step: CheckoutStep): number {
  return STEP_ORDER.indexOf(step)
}

export function isCheckoutComplete(state: CheckoutState): boolean {
  return Boolean(
    state.contact &&
    state.shippingAddress &&
    state.shippingMethod &&
    state.paymentMethod,
  )
}
