import { beforeEach, describe, expect, it } from 'vitest'
import {
  useAddressBookStore,
  getDefaultShippingAddress,
  getDefaultBillingAddress,
  generateAddressId,
} from './address-book-store'
import { sampleAddresses } from './checkout-data'

const INITIAL = sampleAddresses

describe('useAddressBookStore', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
    INITIAL.forEach(a => useAddressBookStore.getState().add(a))
  })

  it('starts with provided addresses', () => {
    expect(useAddressBookStore.getState().addresses.length).toBe(INITIAL.length)
  })

  it('add appends a new address', () => {
    const before = useAddressBookStore.getState().addresses.length
    useAddressBookStore.getState().add({
      id: 'addr-new',
      firstName: 'Jules',
      lastName: 'Park',
      street1: '1 Main',
      city: 'Boston',
      region: 'MA',
      postalCode: '02101',
      country: 'United States',
      countryCode: 'US',
      type: 'shipping',
    })
    expect(useAddressBookStore.getState().addresses.length).toBe(before + 1)
  })

  it('add of a default address unsets default on others', () => {
    useAddressBookStore.getState().add({
      id: 'addr-new',
      firstName: 'Jules',
      lastName: 'Park',
      street1: '1 Main',
      city: 'Boston',
      region: 'MA',
      postalCode: '02101',
      country: 'United States',
      countryCode: 'US',
      type: 'shipping',
      isDefault: true,
    })
    const defaults = useAddressBookStore.getState().addresses.filter(a => a.isDefault)
    expect(defaults.length).toBe(1)
    expect(defaults[0]!.id).toBe('addr-new')
  })

  it('update patches fields', () => {
    const ok = useAddressBookStore.getState().update('addr-1', { city: 'Brooklyn' })
    expect(ok).toBe(true)
    expect(useAddressBookStore.getState().getById('addr-1')?.city).toBe('Brooklyn')
  })

  it('update returns false for missing id', () => {
    expect(useAddressBookStore.getState().update('nope', { city: 'X' })).toBe(false)
  })

  it('update with isDefault clears other defaults', () => {
    useAddressBookStore.getState().update('addr-2', { isDefault: true })
    const defaults = useAddressBookStore.getState().addresses.filter(a => a.isDefault)
    expect(defaults.length).toBe(1)
    expect(defaults[0]!.id).toBe('addr-2')
  })

  it('remove deletes by id', () => {
    const ok = useAddressBookStore.getState().remove('addr-1')
    expect(ok).toBe(true)
    expect(useAddressBookStore.getState().getById('addr-1')).toBeUndefined()
  })

  it('remove returns false for missing id', () => {
    expect(useAddressBookStore.getState().remove('nope')).toBe(false)
  })

  it('setDefault marks one and unmarks others', () => {
    useAddressBookStore.getState().setDefault('addr-2')
    const defaults = useAddressBookStore.getState().addresses.filter(a => a.isDefault)
    expect(defaults.length).toBe(1)
    expect(defaults[0]!.id).toBe('addr-2')
  })

  it('setDefault returns false for missing id', () => {
    expect(useAddressBookStore.getState().setDefault('nope')).toBe(false)
  })

  it('clear empties the list', () => {
    useAddressBookStore.getState().clear()
    expect(useAddressBookStore.getState().addresses).toEqual([])
  })

  it('getById returns the address or undefined', () => {
    expect(useAddressBookStore.getState().getById('addr-3')?.countryCode).toBe('GB')
    expect(useAddressBookStore.getState().getById('missing')).toBeUndefined()
  })

  it('setHydrated toggles the hydrated flag', () => {
    useAddressBookStore.getState().setHydrated(true)
    expect(useAddressBookStore.getState().hydrated).toBe(true)
  })
})

describe('getDefaultShippingAddress', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
    INITIAL.forEach(a => useAddressBookStore.getState().add(a))
  })

  it('returns the default shipping or both address', () => {
    const def = getDefaultShippingAddress(useAddressBookStore.getState())
    expect(def?.id).toBe('addr-1')
  })

  it('falls back to first shipping-or-both if no default', () => {
    useAddressBookStore.getState().update('addr-1', { isDefault: false })
    const def = getDefaultShippingAddress(useAddressBookStore.getState())
    expect(def?.id).toBe('addr-1')
  })
})

describe('getDefaultBillingAddress', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
    INITIAL.forEach(a => useAddressBookStore.getState().add(a))
  })

  it('returns the default billing or both address', () => {
    const def = getDefaultBillingAddress(useAddressBookStore.getState())
    expect(def?.id).toBe('addr-1')
  })
})

describe('generateAddressId', () => {
  it('returns a unique string starting with addr-', () => {
    const a = generateAddressId()
    const b = generateAddressId()
    expect(a).toMatch(/^addr-/)
    expect(b).toMatch(/^addr-/)
    expect(a).not.toBe(b)
  })
})
