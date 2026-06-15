'use client'

import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Copy, Mail, Check, Link as LinkIcon, Globe, MessageCircle } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { cn } from '@/lib/utils'

export interface WishlistShareModalProps {
  url: string
  title?: ReactNode
  description?: ReactNode
  onCopy?: (url: string) => void
  onEmail?: (url: string) => void
  emailSubject?: string
  emailBody?: string
  showEmail?: boolean
  showFacebook?: boolean
  showTwitter?: boolean
  children?: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | 'full'
  contentClassName?: string
}

async function copyToClipboard(value: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      return false
    }
  }
  return false
}

export function WishlistShareModal({
  url,
  title = 'Share your wishlist',
  description = 'Send a link to friends and family. They\'ll be able to view every item you\'ve saved.',
  onCopy,
  onEmail,
  emailSubject = 'My MERIDIAN Wishlist',
  emailBody,
  showEmail = true,
  showFacebook = true,
  showTwitter = true,
  open,
  onOpenChange,
  size,
  contentClassName,
  defaultOpen,
}: WishlistShareModalProps): React.ReactElement {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCopy = async () => {
    setError(null)
    const ok = await copyToClipboard(url)
    if (ok) {
      setCopied(true)
      onCopy?.(url)
      setTimeout(() => setCopied(false), 2000)
    } else {
      setError('Copy failed. Select the link and copy manually.')
    }
  }

  const handleEmail = () => {
    onEmail?.(url)
    const body = encodeURIComponent(emailBody ?? `Take a look at my wishlist: ${url}`)
    const subject = encodeURIComponent(emailSubject)
    const href = `mailto:?subject=${subject}&body=${body}`
    if (typeof window !== 'undefined') {
      window.location.href = href
    }
  }

  const handleUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
  }

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
  const twitterHref = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent('My MERIDIAN Wishlist')}`

  return (
    <Modal
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange } : {})}
      title={title}
      {...(description ? { description } : {})}
      size={size ?? 'md'}
      {...(contentClassName ? { contentClassName } : {})}
    >
      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="wishlist-share-url" className="mb-1.5 block text-2xs font-semibold uppercase tracking-widest text-ink-500">
            Wishlist link
          </label>
          <div className="flex items-stretch gap-2">
            <div className="relative flex-1">
              <LinkIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                id="wishlist-share-url"
                type="url"
                readOnly
                value={url}
                onChange={handleUrlChange}
                aria-label="Wishlist share URL"
                className="h-10 w-full rounded-sm border border-stone-300 bg-paper-100 pl-9 pr-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
              />
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-live="polite"
              className={cn(
                'inline-flex h-10 items-center justify-center gap-1.5 rounded-sm px-4 text-xs font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
                copied ? 'bg-sage-700 text-paper-50' : 'bg-ink-900 text-paper-100 hover:bg-ink-800',
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          {error ? (
            <p className="mt-1.5 text-xs text-ember-700" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-2xs font-semibold uppercase tracking-widest text-ink-500">Share via</p>
          <div className="flex flex-wrap gap-2">
            {showEmail ? (
              <button
                type="button"
                onClick={handleEmail}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Email
              </button>
            ) : null}
            {showFacebook ? (
              <a
                href={facebookHref}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Facebook
              </a>
            ) : null}
            {showTwitter ? (
              <a
                href={twitterHref}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Twitter
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  )
}
