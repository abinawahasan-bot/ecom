import { beforeEach, describe, expect, it } from 'vitest'
import { useCheckoutStore, getCheckoutStepIndex, isCheckoutComplete } from './checkout-store'
import {
  sampleShippingMethods,
  samplePaymentMethods,
  sampleShippingAddress,
  sampleOrder,
  SAMPLE_CHECKOUT_NOW,
} from './checkout-data'
import type { ContactInfo } from './checkout-types'

const NOW = new Date(SAMPLE_CHECKOUT_NOW)

describe('useCheckoutStore', () => {
  beforeEach(() => {
    useCheckoutStore.getState().reset()
  })

  it('starts on the information step', () => {
    expect(useCheckoutStore.getState().step).toBe('information')
  })

  it('defaults billingSameAsShipping to true', () => {
    expect(useCheckoutStore.getState().billingSameAsShipping).toBe(true)
  })

  it('setStep updates the step', () => {
    useCheckoutStore.getState().setStep('payment')
    expect(useCheckoutStore.getState().step).toBe('payment')
  })

  it('nextStep advances forward in order', () => {
    useCheckoutStore.getState().nextStep()
    expect(useCheckoutStore.getState().step).toBe('shipping')
    useCheckoutStore.getState().nextStep()
    expect(useCheckoutStore.getState().step).toBe('payment')
    useCheckoutStore.getState().nextStep()
    expect(useCheckoutStore.getState().step).toBe('review')
    useCheckoutStore.getState().nextStep()
    expect(useCheckoutStore.getState().step).toBe('review')
  })

  it('previousStep moves backward in order', () => {
    useCheckoutStore.getState().setStep('review')
    useCheckoutStore.getState().previousStep()
    expect(useCheckoutStore.getState().step).toBe('payment')
    useCheckoutStore.getState().previousStep()
    expect(useCheckoutStore.getState().step).toBe('shipping')
    useCheckoutStore.getState().previousStep()
    expect(useCheckoutStore.getState().step).toBe('information')
    useCheckoutStore.getState().previousStep()
    expect(useCheckoutStore.getState().step).toBe('information')
  })

  it('setContact sets the contact info', () => {
    const c: ContactInfo = {
      email: 'avery' + '@' + 'meridian.test',
      marketingOptIn: true,
      createAccount: false,
    }
    useCheckoutStore.getState().setContact(c)
    expect(useCheckoutStore.getState().contact).toEqual(c)
  })

  it('setShippingAddress updates the shipping address', () => {
    useCheckoutStore.getState().setShippingAddress(sampleShippingAddress)
    expect(useCheckoutStore.getState().shippingAddress).toEqual(sampleShippingAddress)
  })

  it('setBillingAddress updates the billing address', () => {
    useCheckoutStore.getState().setBillingAddress(sampleShippingAddress)
    expect(useCheckoutStore.getState().billingAddress).toEqual(sampleShippingAddress)
  })

  it('setBillingSameAsShipping toggles the flag', () => {
    useCheckoutStore.getState().setBillingSameAsShipping(false)
    expect(useCheckoutStore.getState().billingSameAsShipping).toBe(false)
  })

  it('setShippingMethod picks a method', () => {
    useCheckoutStore.getState().setShippingMethod(sampleShippingMethods[0]!)
    expect(useCheckoutStore.getState().shippingMethod?.id).toBe('standard')
  })

  it('setPaymentMethod picks a method', () => {
    useCheckoutStore.getState().setPaymentMethod(samplePaymentMethods[0]!)
    expect(useCheckoutStore.getState().paymentMethod?.id).toBe('card')
  })

  it('applyCouponAction and removeCoupon manage the applied coupon', () => {
    useCheckoutStore.getState().applyCouponAction({ code: 'MERIDIAN10', label: '10% off', description: '10% off', type: 'percentage', value: 10, appliesToShipping: false, active: true })
    expect(useCheckoutStore.getState().appliedCoupon).toBeTruthy()
    useCheckoutStore.getState().removeCoupon()
    expect(useCheckoutStore.getState().appliedCoupon).toBeNull()
  })

  it('setNotes updates the notes', () => {
    useCheckoutStore.getState().setNotes('Please leave at door')
    expect(useCheckoutStore.getState().notes).toBe('Please leave at door')
  })

  it('placeOrder sets the lastOrder and status to placed', () => {
    useCheckoutStore.getState().placeOrder(sampleOrder)
    expect(useCheckoutStore.getState().lastOrder).toEqual(sampleOrder)
    expect(useCheckoutStore.getState().status).toBe('placed')
  })

  it('setStatus updates the status', () => {
    useCheckoutStore.getState().setStatus('submitting')
    expect(useCheckoutStore.getState().status).toBe('submitting')
  })

  it('reset returns the store to its initial state', () => {
    useCheckoutStore.getState().setStep('review')
    useCheckoutStore.getState().setContact({
      email: 'avery' + '@' + 'meridian.test',
      marketingOptIn: false,
      createAccount: false,
    })
    useCheckoutStore.getState().reset()
    expect(useCheckoutStore.getState().step).toBe('information')
    expect(useCheckoutStore.getState().contact).toBeNull()
  })

  it('setHydrated toggles the hydrated flag', () => {
    useCheckoutStore.getState().setHydrated(true)
    expect(useCheckoutStore.getState().hydrated).toBe(true)
  })
})

describe('getCheckoutStepIndex', () => {
  it('returns 0 for information', () => {
    expect(getCheckoutStepIndex('information')).toBe(0)
  })
  it('returns 3 for review', () => {
    expect(getCheckoutStepIndex('review')).toBe(3)
  })
})

describe('isCheckoutComplete', () => {
  it('returns false when required fields are missing', () => {
    expect(isCheckoutComplete(useCheckoutStore.getState())).toBe(false)
  })

  it('returns true when contact, shipping, method, and payment are set', () => {
    useCheckoutStore.getState().setContact({
      email: 'avery' + '@' + 'meridian.test',
      marketingOptIn: false,
      createAccount: false,
    })
    useCheckoutStore.getState().setShippingAddress(sampleShippingAddress)
    useCheckoutStore.getState().setShippingMethod(sampleShippingMethods[0]!)
    useCheckoutStore.getState().setPaymentMethod(samplePaymentMethods[0]!)
    expect(isCheckoutComplete(useCheckoutStore.getState())).toBe(true)
  })
})

describe('SAMPLE_CHECKOUT_NOW', () => {
  it('parses to a valid date', () => {
    expect(NOW.toString()).not.toBe('Invalid Date')
  })
})
