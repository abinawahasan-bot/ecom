import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Page not found — MERIDIAN',
}

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper px-6 text-center">
      <p className="text-2xs font-semibold uppercase tracking-widest text-ink-400">404</p>
      <h1 className="mt-4 font-serif text-4xl font-light tracking-tighter text-ink-900 sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-ink-500">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-8 flex items-center gap-4">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800"
        >
          Home
        </Link>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-6 text-xs font-medium uppercase tracking-wider text-ink-700 hover:border-ink-900 hover:text-ink-900"
        >
          Shop
        </Link>
      </div>
    </div>
  )
}
