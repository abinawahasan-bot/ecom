'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Leaf, Recycle, Ruler, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SiteFooterPromise {
  icon: LucideIcon
  title: string
  body: string
}

export interface SiteFooterProps {
  id?: string
  logo?: React.ReactNode
  promise?: SiteFooterPromise[]
  manifesto?: { title: string; body: string; href?: string; hrefLabel?: string }
  image?: { src: string; alt: string }
  theme?: 'light' | 'paper' | 'dark'
  className?: string
}

const DEFAULT_PROMISES: SiteFooterPromise[] = [
  { icon: Leaf, title: 'Considered materials', body: 'Natural fibres, traceable mills, no greenwashing.' },
  { icon: Ruler, title: 'Made to last', body: 'Engineered for a decade of use, repairable by design.' },
  { icon: Recycle, title: 'Carbon labelled', body: 'Per-product footprint, published on every PDP.' },
]

const THEME_STYLES: Record<NonNullable<SiteFooterProps['theme']>, string> = {
  light: 'bg-paper-100 text-ink-900',
  paper: 'bg-paper-200 text-ink-900',
  dark: 'bg-ink-900 text-paper-100',
}

export function SiteFooter({
  id,
  logo,
  promise = DEFAULT_PROMISES,
  manifesto = {
    title: 'We are a small company that believes buying less and buying better is the only form of luxury that matters.',
    body: 'Every object is made to outlive the trend. We do not run promotions to manufacture value. We name the mill, the farm, the tannery. We do not shout.',
    href: '/about',
    hrefLabel: 'Read our manifesto',
  },
  image = { src: '/brand/atelier.jpg', alt: 'A quiet studio interior' },
  theme = 'paper',
  className,
}: SiteFooterProps) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="site-footer"
      className={cn('w-full', THEME_STYLES[theme], className)}
    >
      <div className="mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div className="flex flex-col gap-8">
            {logo ? (
              <div data-testid="site-footer-logo" className="font-serif text-2xl tracking-tighter">
                {logo}
              </div>
            ) : null}

            <div className="flex flex-col gap-4">
              <p className="text-2xs font-medium uppercase tracking-widest opacity-70">
                Our promise
              </p>
              <h2
                id={id ? `${id}-title` : undefined}
                data-testid="site-footer-title"
                className="font-serif text-2xl font-light leading-tight tracking-tighter sm:text-3xl lg:text-4xl"
              >
                {manifesto.title}
              </h2>
              {manifesto.body ? (
                <p className="max-w-xl text-sm leading-relaxed opacity-80 sm:text-base">
                  {manifesto.body}
                </p>
              ) : null}
              {manifesto.href ? (
                <Link
                  href={manifesto.href}
                  data-testid="site-footer-manifesto-cta"
                  className="group mt-2 inline-flex w-fit items-center gap-1.5 text-sm font-medium underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
                >
                  {manifesto.hrefLabel ?? 'Learn more'}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>

            {promise.length > 0 ? (
              <ul
                data-testid="site-footer-promises"
                className="mt-2 grid grid-cols-1 gap-6 border-t border-current/10 pt-8 sm:grid-cols-3"
              >
                {promise.map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex flex-col gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-current/20"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="text-sm font-medium">{title}</h3>
                    <p className="text-xs leading-relaxed opacity-70">{body}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-paper-300 lg:aspect-[3/4]">
            <Image
              src={image.src}
              alt={image.alt}
              width={1200}
              height={1600}
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
