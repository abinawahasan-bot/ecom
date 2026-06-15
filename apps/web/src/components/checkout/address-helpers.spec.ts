import { describe, expect, it } from 'vitest'
import {
  validateAddress,
  validateContact,
  formatAddress,
  maskAddress,
  compareAddresses,
  emptyAddress,
  isAddressComplete,
} from './address-helpers'
import { sampleCountries } from './checkout-data'
import type { Address, ContactInfo } from './checkout-types'

const US = sampleCountries.find(c => c.code === 'US')!
const GB = sampleCountries.find(c => c.code === 'GB')!

function fullAddress(overrides: Partial<Address> = {}): Address {
  return {
    id: 'addr-test',
    firstName: 'Avery',
    lastName: 'Morgan',
    street1: '482 Mercer Street',
    city: 'New York',
    region: 'NY',
    postalCode: '10012',
    country: 'United States',
    countryCode: 'US',
    phone: '+1 212 555 0190',
    type: 'shipping',
    ...overrides,
  }
}

describe('validateAddress', () => {
  it('passes for a complete US address', () => {
    const result = validateAddress(fullAddress(), US)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('requires firstName, lastName, street1, city, region, postalCode, country', () => {
    const result = validateAddress({ firstName: 'Avery' }, US)
    expect(result.valid).toBe(false)
    expect(result.errors).toContain('lastName_required')
    expect(result.errors).toContain('street1_required')
    expect(result.errors).toContain('city_required')
    expect(result.errors).toContain('region_required')
    expect(result.errors).toContain('postalCode_required')
    expect(result.errors).toContain('country_required')
    expect(result.errors).not.toContain('firstName_required')
  })

  it('skips region requirement when country.requiresRegion is false', () => {
    const addr = fullAddress({ region: '', countryCode: 'GB', country: 'United Kingdom' })
    const result = validateAddress(addr, GB)
    expect(result.errors).not.toContain('region_required')
  })

  it('flags invalid postal code via country regex', () => {
    const result = validateAddress(fullAddress({ postalCode: 'not-a-zip' }), US)
    expect(result.errors).toContain('postalCode_invalid')
  })

  it('flags invalid phone when present', () => {
    const result = validateAddress(fullAddress({ phone: 'abc' }), US)
    expect(result.errors).toContain('phone_invalid')
  })

  it('passes with valid international phone', () => {
    const result = validateAddress(fullAddress({ phone: '+44 20 7946 0958' }), US)
    expect(result.errors).not.toContain('phone_invalid')
  })
})

describe('validateContact', () => {
  it('passes for valid email only', () => {
    const result = validateContact({ email: 'avery' + '@' + 'example.com', marketingOptIn: false, createAccount: false })
    expect(result.valid).toBe(true)
  })

  it('passes for a valid contact with phone', () => {
    const result = validateContact({ email: 'avery' + '@' + 'meridian.test', phone: '+1 212 555 0190', marketingOptIn: false, createAccount: false })
    expect(result.valid).toBe(true)
  })

  it('flags missing or malformed email', () => {
    const empty = validateContact({ email: '', marketingOptIn: false, createAccount: false })
    expect(empty.errors).toContain('email_required')
    const bad = validateContact({ email: 'not-an-email', marketingOptIn: false, createAccount: false })
    expect(bad.errors).toContain('email_invalid')
  })

  it('requires firstName, lastName, and password when createAccount is true', () => {
    const result = validateContact({
      email: 'avery' + '@' + 'meridian.test',
      marketingOptIn: false,
      createAccount: true,
    })
    expect(result.errors).toContain('firstName_required')
    expect(result.errors).toContain('lastName_required')
    expect(result.errors).toContain('password_too_short')
  })

  it('passes createAccount with full fields', () => {
    const c: Partial<ContactInfo> = {
      email: 'avery' + '@' + 'meridian.test',
      firstName: 'Avery',
      lastName: 'Morgan',
      password: 'longenoughpw',
      marketingOptIn: false,
      createAccount: true,
    }
    expect(validateContact(c).valid).toBe(true)
  })

  it('flags invalid phone', () => {
    const result = validateContact({ email: 'avery' + '@' + 'meridian.test', phone: 'xyz', marketingOptIn: false, createAccount: false })
    expect(result.errors).toContain('phone_invalid')
  })
})

describe('formatAddress', () => {
  it('joins all parts with comma by default', () => {
    const out = formatAddress(fullAddress())
    expect(out).toContain('Avery Morgan')
    expect(out).toContain('482 Mercer Street')
    expect(out).toContain('New York, NY 10012')
    expect(out).toContain('United States')
  })

  it('uses newlines when multiline is true', () => {
    const out = formatAddress(fullAddress(), { multiline: true })
    expect(out.split('\n').length).toBeGreaterThan(2)
  })

  it('masks digits when mask is true', () => {
    const out = formatAddress(fullAddress(), { mask: true })
    expect(out).not.toContain('482')
    expect(out).not.toContain('10012')
    expect(out).toContain('•')
  })
})

describe('maskAddress', () => {
  it('masks all digits in street1, postalCode, phone, street2', () => {
    const masked = maskAddress(fullAddress())
    expect(masked.street1).not.toContain('482')
    expect(masked.postalCode).not.toContain('10012')
    expect(masked.phone).not.toContain('212')
  })
})

describe('compareAddresses', () => {
  it('returns true for identical fields', () => {
    const a = fullAddress()
    const b = fullAddress()
    expect(compareAddresses(a, b)).toBe(true)
  })

  it('returns false if street differs', () => {
    expect(compareAddresses(fullAddress(), fullAddress({ street1: '999 Broadway' }))).toBe(false)
  })
})

describe('emptyAddress', () => {
  it('returns a skeleton address with US defaults', () => {
    const e = emptyAddress()
    expect(e.countryCode).toBe('US')
    expect(e.type).toBe('shipping')
    expect(e.id).toBe('')
  })
})

describe('isAddressComplete', () => {
  it('returns true for a full address', () => {
    expect(isAddressComplete(fullAddress())).toBe(true)
  })
  it('returns false for an empty address', () => {
    expect(isAddressComplete(emptyAddress())).toBe(false)
  })
})
