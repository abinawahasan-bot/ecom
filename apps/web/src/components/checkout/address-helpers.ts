import type {
  Address,
  AddressValidation,
  ContactInfo,
  ContactValidation,
  Country,
} from './checkout-types'

export type { AddressValidation, ContactValidation }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^[+]?[\d\s().-]{7,20}$/

export function validateAddress(address: Partial<Address>, country?: Country): AddressValidation {
  const errors: AddressValidation['errors'] = []

  if (!address.firstName?.trim()) errors.push('firstName_required')
  if (!address.lastName?.trim()) errors.push('lastName_required')
  if (!address.street1?.trim()) errors.push('street1_required')
  if (!address.city?.trim()) errors.push('city_required')
  if (country?.requiresRegion !== false && !address.region?.trim()) errors.push('region_required')
  if (!address.postalCode?.trim()) {
    errors.push('postalCode_required')
  } else if (country?.postalCodePattern) {
    const pattern = new RegExp(country.postalCodePattern, 'i')
    if (!pattern.test(address.postalCode.trim())) errors.push('postalCode_invalid')
  }
  if (!address.country?.trim()) errors.push('country_required')
  if (address.phone && !PHONE_PATTERN.test(address.phone)) errors.push('phone_invalid')

  return { valid: errors.length === 0, errors }
}

export function validateContact(contact: Partial<ContactInfo>, minPasswordLength = 8): ContactValidation {
  const errors: ContactValidation['errors'] = []

  if (!contact.email?.trim()) {
    errors.push('email_required')
  } else if (!EMAIL_PATTERN.test(contact.email.trim())) {
    errors.push('email_invalid')
  }
  if (contact.phone && !PHONE_PATTERN.test(contact.phone)) errors.push('phone_invalid')
  if (contact.createAccount) {
    if (!contact.firstName?.trim()) errors.push('firstName_required')
    if (!contact.lastName?.trim()) errors.push('lastName_required')
    if (!contact.password || contact.password.length < minPasswordLength) errors.push('password_too_short')
  }
  return { valid: errors.length === 0, errors }
}

export function formatAddress(address: Address, opts: { multiline?: boolean; mask?: boolean } = {}): string {
  const lines: string[] = []
  const name = `${address.firstName} ${address.lastName}`.trim()
  lines.push(name)
  if (address.company) lines.push(address.company)
  lines.push(address.street1)
  if (address.street2) lines.push(address.street2)
  const cityLine = [address.city, address.region].filter(Boolean).join(', ')
  lines.push(`${cityLine} ${address.postalCode}`.trim())
  lines.push(address.country)
  const formatted = lines.join(opts.multiline ? '\n' : ', ')
  if (opts.mask) {
    return formatted
      .replace(/\d/g, '•')
      .replace(/•+/g, (m) => (m.length > 3 ? `•${m.length - 1}` : m))
  }
  return formatted
}

export function maskAddress(address: Address): Address {
  return {
    ...address,
    street1: address.street1.replace(/\d/g, '•'),
    ...(address.street2 ? { street2: address.street2.replace(/\d/g, '•') } : {}),
    postalCode: address.postalCode.replace(/\d/g, '•'),
    ...(address.phone ? { phone: address.phone.replace(/\d/g, '•') } : {}),
  }
}

export function compareAddresses(a: Address, b: Address): boolean {
  return (
    a.firstName === b.firstName &&
    a.lastName === b.lastName &&
    a.street1 === b.street1 &&
    a.street2 === b.street2 &&
    a.city === b.city &&
    a.region === b.region &&
    a.postalCode === b.postalCode &&
    a.countryCode === b.countryCode
  )
}

export function emptyAddress(): Address {
  return {
    id: '',
    firstName: '',
    lastName: '',
    street1: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    countryCode: 'US',
    type: 'shipping',
  }
}

export function emptyContact(): ContactInfo {
  return {
    email: '',
    marketingOptIn: false,
    createAccount: false,
  }
}

export function isAddressComplete(address: Partial<Address>): boolean {
  return validateAddress(address).valid
}
