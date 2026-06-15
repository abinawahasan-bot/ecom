'use client'

import { ReactNode, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { SessionProvider } from '@/lib/auth/use-auth'
import { ToastProvider } from '@/components/toast'
import { analyticsAdapter } from '@/lib/adapters/analytics'
import { monitoringAdapter } from '@/lib/adapters/monitoring'

function AnalyticsTracker({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === 'undefined') return
    analyticsAdapter.pageView(pathname, document.title)
  }, [pathname])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handler = (event: ErrorEvent) => {
      monitoringAdapter.captureException(event.error ?? new Error(event.message), {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      })
    }
    window.addEventListener('error', handler)
    const rejectionHandler = (event: PromiseRejectionEvent) => {
      monitoringAdapter.captureException(event.reason instanceof Error ? event.reason : new Error(String(event.reason)), { unhandledRejection: true })
    }
    window.addEventListener('unhandledrejection', rejectionHandler)
    return () => {
      window.removeEventListener('error', handler)
      window.removeEventListener('unhandledrejection', rejectionHandler)
    }
  }, [])

  return <>{children}</>
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              if (error instanceof Error && /4\d\d/.test(error.message)) return false
              return failureCount < 2
            },
          },
          mutations: { retry: false },
        },
      }),
  )

  return (
    <QueryClientProvider client={client}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <SessionProvider>
          <ToastProvider>
            <AnalyticsTracker>{children}</AnalyticsTracker>
          </ToastProvider>
        </SessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
