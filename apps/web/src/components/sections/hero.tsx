'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface HeroAction {
  label: string
  href: string
  variant?: 'primary' | 'secondary' | 'ghost'
  icon?: LucideIcon
}

export interface HeroProps {
  eyebrow?: string
  title: string
  subtitle?: string
  body?: string
  primaryAction: HeroAction
  secondaryAction?: HeroAction
  image: { src: string; alt: string; width?: number; height?: number; priority?: boolean }
  imagePosition?: 'right' | 'left' | 'bottom'
  badge?: string
  align?: 'left' | 'center'
  theme?: 'light' | 'dark' | 'paper'
  fullHeight?: boolean
  className?: string
}

const THEME_STYLES: Record<NonNullable<HeroProps['theme']>, string> = {
  light: 'bg-paper-100 text-ink-900',
  dark: 'bg-ink-900 text-paper-100',
  paper: 'bg-paper-200 text-ink-900',
}

const ACTION_STYLES: Record<NonNullable<HeroAction['variant']>, string> = {
  primary: 'bg-ink-900 text-paper-100 hover:bg-ink-800 focus-visible:ring-ink-900',
  secondary: 'bg-paper-50 text-ink-900 border border-ink-900 hover:bg-ink-900 hover:text-paper-100 focus-visible:ring-ink-900',
  ghost: 'bg-transparent text-ink-900 hover:underline underline-offset-4 focus-visible:ring-ink-900',
}

export function Hero({
  eyebrow,
  title,
  subtitle,
  body,
  primaryAction,
  secondaryAction,
  image,
  imagePosition = 'right',
  badge,
  align = 'left',
  theme = 'light',
  fullHeight = false,
  className,
}: HeroProps) {
  const isImageBottom = imagePosition === 'bottom'
  const isImageLeft = imagePosition === 'left'
  const PrimaryIcon = primaryAction.icon ?? ChevronRight
  const SecondaryIcon = secondaryAction?.icon

  return (
    <section
      aria-labelledby="hero-title"
      data-testid="hero-section"
      className={cn(
        'relative w-full overflow-hidden',
        THEME_STYLES[theme],
        fullHeight ? 'min-h-[600px] lg:min-h-[720px]' : '',
        className,
      )}
    >
      <div
        className={cn(
          'mx-auto grid w-full max-w-[1600px] items-center gap-8 px-6 py-16 sm:px-8 sm:py-20 lg:gap-16 lg:px-12 lg:py-28',
          isImageBottom
            ? 'grid-cols-1'
            : isImageLeft
              ? 'lg:grid-cols-[1fr_minmax(0,1.1fr)]'
              : 'lg:grid-cols-[minmax(0,1.1fr)_1fr]',
          fullHeight ? 'min-h-[inherit]' : '',
        )}
      >
        <div
          className={cn(
            'flex flex-col gap-6',
            isImageBottom ? 'order-2' : isImageLeft ? 'order-2 lg:order-1' : 'order-2 lg:order-1',
            align === 'center' ? 'items-center text-center' : 'items-start',
          )}
        >
          {eyebrow ? (
            <p
              data-testid="hero-eyebrow"
              className="text-2xs font-medium uppercase tracking-widest opacity-70"
            >
              {eyebrow}
            </p>
          ) : null}

          {badge ? (
            <span
              data-testid="hero-badge"
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-current px-2.5 py-1 text-2xs font-medium uppercase tracking-wider opacity-80"
            >
              {badge}
            </span>
          ) : null}

          <h1
            id="hero-title"
            data-testid="hero-title"
            className={cn(
              'font-serif font-light tracking-tighter',
              'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl',
              fullHeight ? 'lg:text-7xl xl:text-8xl' : '',
            )}
          >
            {title}
            {subtitle ? (
              <span className="block font-serif font-light italic opacity-80">
                {subtitle}
              </span>
            ) : null}
          </h1>

          {body ? (
            <p
              data-testid="hero-body"
              className="max-w-xl text-base leading-relaxed opacity-80 sm:text-lg"
            >
              {body}
            </p>
          ) : null}

          <div className={cn('flex flex-wrap items-center gap-3 pt-2', align === 'center' ? 'justify-center' : '')}>
            <Link
              href={primaryAction.href}
              data-testid="hero-primary-action"
              className={cn(
                'inline-flex h-12 items-center justify-center gap-2 rounded-sm px-6 text-sm font-medium tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-current',
                ACTION_STYLES[primaryAction.variant ?? 'primary'],
              )}
            >
              {primaryAction.label}
              <PrimaryIcon className="h-4 w-4" aria-hidden="true" />
            </Link>

            {secondaryAction ? (
              <Link
                href={secondaryAction.href}
                data-testid="hero-secondary-action"
                className={cn(
                  'inline-flex h-12 items-center justify-center gap-2 rounded-sm px-6 text-sm font-medium tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-current',
                  ACTION_STYLES[secondaryAction.variant ?? 'ghost'],
                )}
              >
                {secondaryAction.label}
                {SecondaryIcon ? <SecondaryIcon className="h-4 w-4" aria-hidden="true" /> : null}
              </Link>
            ) : null}
          </div>
        </div>

        <div
          className={cn(
            'relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-paper-200 sm:aspect-[3/4] lg:aspect-[4/5]',
            isImageBottom ? 'order-1 aspect-[16/9] sm:aspect-[21/9]' : 'order-1 lg:order-2',
          )}
        >
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width ?? 1200}
            height={image.height ?? 1500}
            priority={image.priority ?? true}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  )
}
