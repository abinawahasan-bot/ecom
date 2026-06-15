'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Unhandled error:', error)
  }, [error])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper px-6 text-center">
      <p className="text-2xs font-semibold uppercase tracking-widest text-ink-400">Error</p>
      <h1 className="mt-4 font-serif text-4xl font-light tracking-tighter text-ink-900 sm:text-5xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-ink-500">
        An unexpected error occurred. Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-8 inline-flex h-11 items-center justify-center rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800"
      >
        Try again
      </button>
    </div>
  )
}
