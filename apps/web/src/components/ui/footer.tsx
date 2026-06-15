import Link from 'next/link'
import { AtSign, Globe, Link as LinkIcon, Share2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FooterColumn {
  title: string
  links: { label: string; href: string; external?: boolean }[]
}

export interface FooterProps {
  logo: React.ReactNode
  tagline?: string
  columns?: FooterColumn[]
  newsletter?: {
    title?: string
    description?: string
    placeholder?: string
    cta?: string
    onSubmit?: (email: string) => void
    actionHref?: string
  }
  social?: {
    label: string
    href: string
  }[]
  paymentMethods?: string[]
  legal?: { label: string; href: string }[]
  copyright?: string
  className?: string
}

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  instagram: AtSign,
  twitter: AtSign,
  youtube: Globe,
  facebook: Share2,
  tiktok: LinkIcon,
  linkedin: LinkIcon,
  github: LinkIcon,
  pinterest: LinkIcon,
  default: Globe,
}

export function Footer({
  logo,
  tagline,
  columns = [],
  newsletter,
  social = [],
  paymentMethods = [],
  legal = [],
  copyright,
  className,
}: FooterProps) {
  const year = new Date().getFullYear()
  const resolvedCopyright = copyright ?? `© ${year} Meridian. All rights reserved.`

  return (
    <footer
      className={cn(
        'mt-auto border-t border-stone-200 bg-paper-100 text-ink-700',
        className,
      )}
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Site footer
      </h2>
      <div className="container py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" aria-label="Home" className="inline-flex items-center text-ink-900">
              {logo}
            </Link>
            {tagline ? <p className="mt-3 max-w-xs text-sm text-ink-500">{tagline}</p> : null}
            {newsletter ? (
              <form
                className="mt-6 flex flex-col gap-2"
                onSubmit={e => {
                  e.preventDefault()
                  const form = e.currentTarget
                  const data = new FormData(form)
                  const email = (data.get('email') as string) ?? ''
                  if (newsletter.onSubmit) newsletter.onSubmit(email)
                }}
                action={newsletter.actionHref}
                method="post"
                aria-label={newsletter.title ?? 'Newsletter signup'}
              >
                {newsletter.title ? (
                  <h3 className="font-serif text-base text-ink-900">{newsletter.title}</h3>
                ) : null}
                {newsletter.description ? (
                  <p className="text-xs text-ink-500">{newsletter.description}</p>
                ) : null}
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email
                </label>
                <div className="flex gap-2">
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    name="email"
                    required
                    placeholder={newsletter.placeholder ?? 'your@email.com'}
                    autoComplete="email"
                    className="h-11 flex-1 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center justify-center rounded-sm bg-ink-900 px-4 text-sm font-medium text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 focus-visible:ring-offset-paper-100"
                  >
                    {newsletter.cta ?? 'Subscribe'}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-4">
            {columns.map(column => (
              <div key={column.title}>
                <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-900">{column.title}</h3>
                <ul role="list" className="mt-4 space-y-2.5">
                  {column.links.map(link => (
                    <li key={link.href}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-sm text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-sm text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col-reverse items-start gap-6 border-t border-stone-200 pt-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
            <p className="text-xs text-ink-500">{resolvedCopyright}</p>
            {legal.length > 0 ? (
              <ul role="list" className="flex flex-wrap gap-x-4 gap-y-1">
                {legal.map(link => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-xs text-ink-500 transition-colors hover:text-ink-900">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {social.length > 0 ? (
            <ul role="list" className="flex items-center gap-3" aria-label="Social media">
              {social.map(item => {
                const Icon = SOCIAL_ICONS[item.label.toLowerCase()]
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={item.label}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                    >
                      {Icon ? <Icon className="h-4 w-4" aria-hidden={true} /> : <span className="text-xs uppercase tracking-wider">{item.label.slice(0, 2)}</span>}
                    </a>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
        {paymentMethods.length > 0 ? (
          <div className="mt-6 flex flex-wrap items-center gap-2 lg:justify-end" aria-label="Accepted payment methods">
            {paymentMethods.map(method => (
              <span
                key={method}
                className="rounded-sm border border-stone-300 bg-paper-50 px-2.5 py-1 text-2xs font-medium uppercase tracking-wider text-ink-500"
              >
                {method}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </footer>
  )
}
