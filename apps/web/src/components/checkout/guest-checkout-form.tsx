'use client'

import { useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { validateContact, emptyContact } from './address-helpers'
import type { ContactInfo, ContactValidation } from './checkout-types'

export interface GuestCheckoutFormProps {
  initialContact?: Partial<ContactInfo>
  onSubmit: (contact: ContactInfo) => void
  defaultCreateAccount?: boolean
  className?: string
  formId?: string
  showPhone?: boolean
  showMarketingOptIn?: boolean
  showCreateAccount?: boolean
  submitLabel?: string
}

export function GuestCheckoutForm({
  initialContact,
  onSubmit,
  defaultCreateAccount = false,
  className,
  formId = 'guest-checkout',
  showPhone = true,
  showMarketingOptIn = true,
  showCreateAccount = true,
  submitLabel = 'Continue to shipping',
}: GuestCheckoutFormProps): React.ReactElement {
  const [contact, setContact] = useState<ContactInfo>(() => ({
    ...emptyContact(),
    ...initialContact,
  }))
  const [createAccount, setCreateAccount] = useState<boolean>(defaultCreateAccount)
  const [errors, setErrors] = useState<Set<string>>(new Set())

  const set = <K extends keyof ContactInfo>(key: K, value: ContactInfo[K]): void => {
    setContact(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    const result: ContactValidation = validateContact(contact)
    if (!result.valid) {
      setErrors(new Set(result.errors))
      return
    }
    onSubmit({ ...contact, marketingOptIn: showMarketingOptIn ? contact.marketingOptIn : false })
  }

  const hasError = (key: string): boolean => errors.has(key as never)
  const errorId = (key: string): string => `${formId}-${key}-error`

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      noValidate
      className={cn('flex flex-col gap-4', className)}
      aria-label="Contact information"
    >
      <h3 className="font-serif text-lg text-ink-900">Contact information</h3>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${formId}-email`} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
          Email
          <span aria-hidden={true} className="text-ember-700">*</span>
        </label>
        <input
          id={`${formId}-email`}
          type="email"
          value={contact.email}
          onChange={e => set('email', e.target.value)}
          autoComplete="email"
          required
          aria-invalid={hasError('email_required') || hasError('email_invalid')}
          aria-describedby={errorId('email_invalid')}
          className={cn(
            'h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900',
            (hasError('email_required') || hasError('email_invalid')) && 'border-ember-600 focus:border-ember-600 focus:ring-ember-600',
          )}
        />
        {hasError('email_required') || hasError('email_invalid') ? (
          <p id={errorId('email_invalid')} className="text-2xs text-ember-700" role="alert">
            {hasError('email_required') ? 'Required' : 'Invalid email address'}
          </p>
        ) : null}
      </div>

      {showPhone ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${formId}-phone`} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
            Phone (optional)
          </label>
          <input
            id={`${formId}-phone`}
            type="tel"
            value={contact.phone ?? ''}
            onChange={e => set('phone', e.target.value || undefined)}
            autoComplete="tel"
            aria-invalid={hasError('phone_invalid')}
            aria-describedby={errorId('phone_invalid')}
            className={cn(
              'h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900',
              hasError('phone_invalid') && 'border-ember-600 focus:border-ember-600 focus:ring-ember-600',
            )}
          />
          {hasError('phone_invalid') ? (
            <p id={errorId('phone_invalid')} className="text-2xs text-ember-700" role="alert">
              Invalid phone number
            </p>
          ) : null}
        </div>
      ) : null}

      {showMarketingOptIn ? (
        <label className="flex items-start gap-2 text-xs text-ink-700">
          <input
            type="checkbox"
            checked={contact.marketingOptIn}
            onChange={e => set('marketingOptIn', e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-ink-900"
          />
          <span>Email me with news and offers from MERIDIAN</span>
        </label>
      ) : null}

      {showCreateAccount ? (
        <fieldset className="flex flex-col gap-3 border-t border-stone-200 pt-4">
          <legend className="sr-only">Create account (optional)</legend>
          <label className="flex items-start gap-2 text-xs text-ink-700">
            <input
              type="checkbox"
              checked={createAccount}
              onChange={e => setCreateAccount(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-ink-900"
            />
            <span>Create an account for faster checkout</span>
          </label>
          {createAccount ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-first`} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
                  First name
                </label>
                <input
                  id={`${formId}-first`}
                  type="text"
                  value={contact.firstName ?? ''}
                  onChange={e => set('firstName', e.target.value)}
                  autoComplete="given-name"
                  className="h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${formId}-last`} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
                  Last name
                </label>
                <input
                  id={`${formId}-last`}
                  type="text"
                  value={contact.lastName ?? ''}
                  onChange={e => set('lastName', e.target.value)}
                  autoComplete="family-name"
                  className="h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                />
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label htmlFor={`${formId}-password`} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
                  Password
                </label>
                <input
                  id={`${formId}-password`}
                  type="password"
                  value={contact.password ?? ''}
                  onChange={e => set('password', e.target.value)}
                  autoComplete="new-password"
                  className="h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                />
              </div>
            </div>
          ) : null}
        </fieldset>
      ) : null}

      <div className="pt-2">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 sm:w-auto"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
