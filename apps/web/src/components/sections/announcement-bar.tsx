'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface AnnouncementBarMessage {
  id: string
  text: string
  href?: string
  tone?: 'default' | 'success' | 'warning'
}

export interface AnnouncementBarProps {
  messages: AnnouncementBarMessage[]
  dismissible?: boolean
  dismissKey?: string
  autoRotateMs?: number
  sticky?: 'top' | 'none'
  cta?: { label: string; href: string }
  className?: string
  onDismiss?: (id: string) => void
}

const TONE_STYLES: Record<NonNullable<AnnouncementBarMessage['tone']>, string> = {
  default: 'bg-ink-900 text-paper-100',
  success: 'bg-sage-700 text-paper-50',
  warning: 'bg-ember-600 text-paper-50',
}

function isDismissed(key: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function setDismissed(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, '1')
  } catch {
    /* ignore quota or privacy mode */
  }
}

export function AnnouncementBar({
  messages,
  dismissible = true,
  dismissKey = 'ecom:announcement-dismissed',
  autoRotateMs,
  sticky = 'top',
  cta,
  className,
  onDismiss,
}: AnnouncementBarProps): ReactNode {
  const [index, setIndex] = useState(0)
  const [hidden, setHidden] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
    if (dismissible) setHidden(isDismissed(dismissKey))
  }, [dismissible, dismissKey])

  useEffect(() => {
    if (!autoRotateMs || messages.length <= 1) return
    const timer = window.setInterval(() => {
      setIndex(prev => (prev + 1) % messages.length)
    }, autoRotateMs)
    return () => window.clearInterval(timer)
  }, [autoRotateMs, messages.length])

  if (messages.length === 0) return null
  if (hydrated && hidden) return null
  if (!hydrated) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'flex h-9 w-full items-center justify-center px-4 text-2xs font-medium uppercase tracking-wider',
          TONE_STYLES[messages[0]?.tone ?? 'default'],
          sticky === 'top' ? 'sticky top-0 z-40' : '',
          className,
        )}
      >
        <span className="sr-only">Loading announcement</span>
      </div>
    )
  }

  const message = messages[index] ?? messages[0]
  const tone = message?.tone ?? 'default'

  const handleDismiss = () => {
    setHidden(true)
    if (dismissible) setDismissed(dismissKey)
    onDismiss?.(message?.id ?? '')
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-testid="announcement-bar"
      className={cn(
        'flex h-9 w-full items-center justify-center gap-3 px-4 text-2xs font-medium uppercase tracking-wider',
        TONE_STYLES[tone],
        sticky === 'top' ? 'sticky top-0 z-40' : '',
        className,
      )}
    >
      {messages.length > 1 ? (
        <button
          type="button"
          onClick={() =>
            setIndex(prev => (prev - 1 + messages.length) % messages.length)
          }
          aria-label="Previous announcement"
          className="rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
        >
          <span aria-hidden="true">‹</span>
        </button>
      ) : null}

      <div className="flex min-w-0 items-center gap-2">
        {message?.href ? (
          <Link
            href={message.href}
            className="truncate underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
          >
            {message.text}
          </Link>
        ) : (
          <span className="truncate">{message?.text}</span>
        )}
        {cta ? (
          <Link
            href={cta.href}
            className="hidden shrink-0 rounded-sm border border-current px-2 py-0.5 text-2xs uppercase tracking-wider transition-colors hover:bg-paper-50/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50 sm:inline-block"
          >
            {cta.label}
          </Link>
        ) : null}
      </div>

      {messages.length > 1 ? (
        <span className="hidden tabular-nums text-2xs opacity-70 sm:inline" aria-hidden="true">
          {index + 1} / {messages.length}
        </span>
      ) : null}

      {messages.length > 1 ? (
        <button
          type="button"
          onClick={() => setIndex(prev => (prev + 1) % messages.length)}
          aria-label="Next announcement"
          className="rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
        >
          <span aria-hidden="true">›</span>
        </button>
      ) : null}

      {dismissible ? (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss announcement"
          className="ml-1 rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}
