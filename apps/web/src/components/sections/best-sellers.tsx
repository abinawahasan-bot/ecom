'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, TrendingUp } from 'lucide-react'
import { ProductCard, type ProductCardProps } from '@/components/ui/product-card'
import { cn } from '@/lib/utils'

export interface BestSellersTab {
  id: string
  label: string
  products: ProductCardProps[]
}

export interface BestSellersProps {
  id?: string
  eyebrow?: string
  title?: string
  description?: string
  tabs?: BestSellersTab[]
  products?: ProductCardProps[]
  href?: string
  columns?: 2 | 3 | 4 | 5
  showRank?: boolean
  theme?: 'light' | 'paper' | 'dark'
  className?: string
}

const COLS: Record<NonNullable<BestSellersProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
}

const THEME_STYLES: Record<NonNullable<BestSellersProps['theme']>, string> = {
  light: 'bg-paper-100 text-ink-900',
  paper: 'bg-paper-200 text-ink-900',
  dark: 'bg-ink-900 text-paper-100',
}

function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute left-3 top-3 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ember-600 px-1.5 text-2xs font-semibold uppercase tracking-wider text-paper-50 shadow-sm"
    >
      #{rank}
    </span>
  )
}

export function BestSellers({
  id,
  eyebrow = 'Most loved',
  title = 'Best sellers',
  description,
  tabs,
  products,
  href,
  columns = 4,
  showRank = true,
  theme = 'light',
  className,
}: BestSellersProps) {
  const fallbackProducts: ProductCardProps[] = products ?? []
  const [activeTab, setActiveTab] = useState(tabs?.[0]?.id ?? '')
  const activeProducts = tabs
    ? tabs.find(tab => tab.id === activeTab)?.products ?? fallbackProducts
    : fallbackProducts

  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="best-sellers"
      className={cn('w-full', THEME_STYLES[theme], className)}
    >
      <div className="mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <header className="mb-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-1.5 text-2xs font-medium uppercase tracking-widest opacity-70">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              {eyebrow}
            </p>
            <h2
              id={id ? `${id}-title` : undefined}
              data-testid="best-sellers-title"
              className="font-serif text-3xl font-light tracking-tighter sm:text-4xl lg:text-5xl"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed opacity-80 sm:text-base">
                {description}
              </p>
            ) : null}
          </div>
          {href ? (
            <Link
              href={href}
              data-testid="best-sellers-cta"
              className="group inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
            >
              See the ranking
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        {tabs && tabs.length > 1 ? (
          <div
            role="tablist"
            aria-label="Best seller categories"
            className="mb-8 flex flex-wrap items-center gap-2 border-b border-current/10"
          >
            {tabs.map(tab => {
              const isActive = tab.id === activeTab
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative -mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-current',
                    isActive
                      ? 'border-current'
                      : 'border-transparent opacity-60 hover:opacity-100',
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        ) : null}

        <div
          id={tabs ? `panel-${activeTab}` : undefined}
          role={tabs ? 'tabpanel' : undefined}
          aria-labelledby={tabs ? `tab-${activeTab}` : undefined}
          className={cn('grid gap-6 sm:gap-8', COLS[columns])}
        >
          {activeProducts.map((product, index) => (
            <div key={product.id} className="relative">
              {showRank ? <RankBadge rank={index + 1} /> : null}
              <ProductCard {...product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
