'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface EditorialArticle {
  id: string
  title: string
  excerpt: string
  href: string
  image: { src: string; alt: string }
  category?: string
  readingTime?: number
  publishedAt?: string | Date
  author?: { name: string; avatarUrl?: string }
}

export interface EditorialProps {
  id?: string
  eyebrow?: string
  title?: string
  description?: string
  articles: EditorialArticle[]
  layout?: 'feature' | 'grid' | 'list'
  href?: string
  hrefLabel?: string
  theme?: 'light' | 'paper' | 'dark'
  className?: string
}

const THEME_STYLES: Record<NonNullable<EditorialProps['theme']>, string> = {
  light: 'bg-paper-100 text-ink-900',
  paper: 'bg-paper-200 text-ink-900',
  dark: 'bg-ink-900 text-paper-100',
}

function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

function ArticleCard({
  article,
  variant = 'default',
}: {
  article: EditorialArticle
  variant?: 'default' | 'compact' | 'feature'
}) {
  return (
    <article
      className={cn(
        'group flex flex-col gap-4',
        variant === 'feature' ? 'lg:flex-row lg:gap-10' : '',
      )}
    >
      <Link
        href={article.href}
        data-testid="editorial-article-link"
        className={cn(
          'relative block overflow-hidden rounded-sm bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
          variant === 'feature'
            ? 'aspect-[4/5] w-full lg:aspect-[3/4] lg:w-1/2'
            : 'aspect-[4/3] w-full',
        )}
      >
        <Image
          src={article.image.src}
          alt={article.image.alt}
          width={variant === 'feature' ? 1200 : 800}
          height={variant === 'feature' ? 1600 : 600}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
        />
      </Link>
      <div className={cn('flex flex-col gap-3', variant === 'feature' ? 'lg:w-1/2 lg:py-6' : '')}>
        <div className="flex flex-wrap items-center gap-3 text-2xs font-medium uppercase tracking-wider opacity-70">
          {article.category ? <span>{article.category}</span> : null}
          {article.publishedAt ? <time dateTime={typeof article.publishedAt === 'string' ? article.publishedAt : article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time> : null}
          {article.readingTime ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {article.readingTime} min read
            </span>
          ) : null}
        </div>
        <h3
          className={cn(
            'font-serif font-light tracking-tighter',
            variant === 'feature' ? 'text-3xl sm:text-4xl lg:text-5xl' : 'text-xl sm:text-2xl',
          )}
        >
          <Link
            href={article.href}
            className="underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
          >
            {article.title}
          </Link>
        </h3>
        <p
          className={cn(
            'leading-relaxed opacity-80',
            variant === 'feature' ? 'text-base sm:text-lg' : 'text-sm',
          )}
        >
          {article.excerpt}
        </p>
        {article.author ? (
          <p className="mt-auto text-2xs font-medium uppercase tracking-wider opacity-60">
            By {article.author.name}
          </p>
        ) : null}
      </div>
    </article>
  )
}

export function Editorial({
  id,
  eyebrow = 'Stories',
  title = 'Journal',
  description = 'Field notes, maker conversations, and the thinking behind the objects.',
  articles,
  layout = 'grid',
  href,
  hrefLabel,
  theme = 'light',
  className,
}: EditorialProps) {
  if (articles.length === 0) return null
  const [feature, ...rest] = articles

  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="editorial-section"
      className={cn('w-full', THEME_STYLES[theme], className)}
    >
      <div className="mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <header className="mb-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 text-2xs font-medium uppercase tracking-widest opacity-70">
              {eyebrow}
            </p>
            <h2
              id={id ? `${id}-title` : undefined}
              data-testid="editorial-title"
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
              data-testid="editorial-cta"
              className="group inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
            >
              {hrefLabel ?? 'Read the journal'}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        {layout === 'feature' && feature ? (
          <div className="flex flex-col gap-12 lg:gap-16">
            <ArticleCard article={feature} variant="feature" />
            {rest.length > 0 ? (
              <div className="grid grid-cols-1 gap-10 border-t border-current/10 pt-12 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map(article => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {layout === 'grid' ? (
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map(article => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : null}

        {layout === 'list' ? (
          <div className="flex flex-col divide-y divide-current/10">
            {articles.map(article => (
              <div key={article.id} className="py-8 first:pt-0 last:pb-0">
                <ArticleCard article={article} variant="compact" />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
