'use client'

import { useId, useState, type FormEvent } from 'react'
import { Mail, Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface NewsletterProps {
  id?: string
  eyebrow?: string
  title?: string
  description?: string
  placeholder?: string
  ctaLabel?: string
  perks?: string[]
  onSubmit?: (email: string) => Promise<void> | void
  actionHref?: string
  layout?: 'inline' | 'stacked' | 'card'
  theme?: 'light' | 'paper' | 'dark' | 'autumn' | 'winter' | 'spring' | 'summer'
  className?: string
  successMessage?: string
  errorMessage?: string
}

const THEME_STYLES: Record<NonNullable<NewsletterProps['theme']>, string> = {
  light: 'bg-paper-100 text-ink-900',
  paper: 'bg-paper-200 text-ink-900',
  dark: 'bg-ink-900 text-paper-100',
  autumn: 'bg-[#f4ece1] text-[#3a2418]',
  winter: 'bg-[#eef2f5] text-[#1a2532]',
  spring: 'bg-[#f1f3ed] text-[#2a3322]',
  summer: 'bg-[#fef7e8] text-[#3a2a18]',
}

const INPUT_STYLES: Record<NonNullable<NewsletterProps['theme']>, string> = {
  light: 'border-stone-300 bg-paper-50 text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:ring-ink-900',
  paper: 'border-stone-300 bg-paper-50 text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:ring-ink-900',
  dark: 'border-ink-700 bg-ink-800 text-paper-50 placeholder:text-ink-300 focus:border-paper-50 focus:ring-paper-50',
  autumn: 'border-[#3a2418]/20 bg-paper-50 text-[#3a2418] placeholder:text-[#3a2418]/50 focus:border-[#3a2418] focus:ring-[#3a2418]',
  winter: 'border-[#1a2532]/20 bg-paper-50 text-[#1a2532] placeholder:text-[#1a2532]/50 focus:border-[#1a2532] focus:ring-[#1a2532]',
  spring: 'border-[#2a3322]/20 bg-paper-50 text-[#2a3322] placeholder:text-[#2a3322]/50 focus:border-[#2a3322] focus:ring-[#2a3322]',
  summer: 'border-[#3a2a18]/20 bg-paper-50 text-[#3a2a18] placeholder:text-[#3a2a18]/50 focus:border-[#3a2a18] focus:ring-[#3a2a18]',
}

const BUTTON_STYLES: Record<NonNullable<NewsletterProps['theme']>, string> = {
  light: 'bg-ink-900 text-paper-100 hover:bg-ink-800 focus-visible:ring-ink-900',
  paper: 'bg-ink-900 text-paper-100 hover:bg-ink-800 focus-visible:ring-ink-900',
  dark: 'bg-paper-50 text-ink-900 hover:bg-paper-100 focus-visible:ring-paper-50',
  autumn: 'bg-[#3a2418] text-[#f4ece1] hover:bg-[#2a1810] focus-visible:ring-[#3a2418]',
  winter: 'bg-[#1a2532] text-[#eef2f5] hover:bg-[#0f1820] focus-visible:ring-[#1a2532]',
  spring: 'bg-[#2a3322] text-[#f1f3ed] hover:bg-[#1a2212] focus-visible:ring-[#2a3322]',
  summer: 'bg-[#3a2a18] text-[#fef7e8] hover:bg-[#2a1a08] focus-visible:ring-[#3a2a18]',
}

export function Newsletter({
  id,
  eyebrow = 'Stay close',
  title = 'Quiet emails, on occasion.',
  description = 'New collections, restocks, and the occasional field note. We send less than you think.',
  placeholder = 'Your email',
  ctaLabel = 'Subscribe',
  perks = ['New collection alerts', 'Restock notifications', 'Editorial features'],
  onSubmit,
  actionHref,
  layout = 'card',
  theme = 'light',
  className,
  successMessage = 'Thank you. Please check your inbox to confirm.',
  errorMessage = 'Something went wrong. Please try again.',
}: NewsletterProps) {
  const reactId = useId()
  const formId = id ?? `newsletter-${reactId}`
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [email, setEmail] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!onSubmit) return
    if (!email || !email.includes('@')) {
      setStatus('error')
      return
    }
    try {
      setStatus('submitting')
      await onSubmit(email)
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }

  const isStacked = layout === 'stacked'
  const isCard = layout === 'card'
  const isInline = layout === 'inline'

  return (
    <section
      id={id}
      aria-labelledby={`${formId}-title`}
      data-testid="newsletter-section"
      className={cn('w-full', THEME_STYLES[theme], className)}
    >
      <div
        className={cn(
          'mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24',
          isCard ? 'flex justify-center' : '',
        )}
      >
        <div
          className={cn(
            'flex flex-col gap-6',
            isCard
              ? 'w-full max-w-3xl rounded-sm border border-current/10 bg-paper-50/40 p-8 backdrop-blur-sm sm:p-12'
              : 'w-full',
            isInline ? 'lg:flex-row lg:items-center lg:justify-between lg:gap-16' : '',
          )}
        >
          <div className={cn('flex flex-col gap-3', isInline ? 'lg:max-w-xl' : 'max-w-xl')}>
            <p
              className="inline-flex items-center gap-1.5 text-2xs font-medium uppercase tracking-widest opacity-70"
            >
              <Mail className="h-3 w-3" aria-hidden="true" />
              {eyebrow}
            </p>
            <h2
              id={`${formId}-title`}
              data-testid="newsletter-title"
              className="font-serif text-3xl font-light tracking-tighter sm:text-4xl"
            >
              {title}
            </h2>
            <p className="text-sm leading-relaxed opacity-80 sm:text-base">
              {description}
            </p>
            {perks.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-1.5 text-sm opacity-80" data-testid="newsletter-perks">
                {perks.map(perk => (
                  <li key={perk} className="inline-flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-sage-700" aria-hidden="true" />
                    {perk}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <form
            id={formId}
            onSubmit={handleSubmit}
            action={onSubmit ? undefined : actionHref}
            method={onSubmit ? undefined : 'post'}
            data-testid="newsletter-form"
            aria-describedby={`${formId}-status`}
            className={cn(
              'flex w-full',
              isStacked ? 'flex-col gap-3' : 'flex-col gap-3 sm:flex-row',
              isInline ? 'lg:max-w-md' : isCard ? 'mt-2 max-w-2xl' : 'mt-2 max-w-2xl',
            )}
          >
            <label htmlFor={`${formId}-email`} className="sr-only">
              Email address
            </label>
            <input
              id={`${formId}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={placeholder}
              value={email}
              onChange={e => {
                setEmail(e.target.value)
                if (status !== 'idle') setStatus('idle')
              }}
              disabled={status === 'submitting'}
              data-testid="newsletter-input"
              className={cn(
                'h-12 w-full rounded-sm border px-4 text-sm transition-colors focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50',
                INPUT_STYLES[theme],
                isStacked ? '' : 'sm:flex-1',
              )}
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              data-testid="newsletter-submit"
              className={cn(
                'inline-flex h-12 items-center justify-center gap-2 rounded-sm px-6 text-sm font-medium tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-current disabled:cursor-not-allowed disabled:opacity-50',
                BUTTON_STYLES[theme],
                isStacked ? 'w-full' : 'sm:w-auto',
              )}
            >
              {status === 'submitting' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Sending</span>
                </>
              ) : (
                ctaLabel
              )}
            </button>
          </form>

          <div
            id={`${formId}-status`}
            role="status"
            aria-live="polite"
            data-testid="newsletter-status"
            className="min-h-5 text-xs"
          >
            {status === 'success' ? (
              <p className="text-sage-700">{successMessage}</p>
            ) : status === 'error' ? (
              <p className="text-ember-600">{errorMessage}</p>
            ) : null}
          </div>

          {actionHref && !onSubmit ? (
            <p className="text-2xs uppercase tracking-wider opacity-50">
              We never share your address. Unsubscribe any time.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
