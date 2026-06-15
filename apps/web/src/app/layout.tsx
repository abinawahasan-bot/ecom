import type { Metadata, Viewport } from 'next'
import { ReactNode } from 'react'
import { Providers } from '@/components/providers'
import { SiteHeader } from '@/components/site-header'
import { siteConfig } from '@/lib/config'
import './globals.css'

const useGoogleFonts = process.env.NEXT_USE_GOOGLE_FONTS === 'true'

let interClass: { className: string; variable: string } | null = null
let sourceSerifClass: { className: string; variable: string } | null = null

if (useGoogleFonts) {
  const { Inter, Source_Serif_4 } = require('next/font/google') as { Inter: (opts: Record<string, unknown>) => { className: string; variable: string }; Source_Serif_4: (opts: Record<string, unknown>) => { className: string; variable: string } }
  interClass = Inter({ subsets: ['latin'], variable: '--font-sohne', display: 'swap' })
  sourceSerifClass = Source_Serif_4({ subsets: ['latin'], variable: '--font-tiempos', display: 'swap' })
}

const interVariable = interClass?.variable ?? ''
const sourceSerifVariable = sourceSerifClass?.variable ?? ''
const interClassName = interClass?.className ?? ''
const sourceSerifClassName = sourceSerifClass?.className ?? ''

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: 'Meridian — Considered objects. Enduring design.',
    template: '%s · Meridian',
  },
  description:
    'A curated collection of objects chosen for their craft, longevity, and quiet presence. Made to live with, not just for a season.',
  applicationName: 'Meridian',
  authors: [{ name: 'Meridian' }],
  keywords: ['considered design', 'enduring objects', 'craft', 'minimalism', 'quality'],
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: 'website',
    siteName: 'Meridian',
    title: 'Meridian — Considered objects. Enduring design.',
    description:
      'A curated collection of objects chosen for their craft, longevity, and quiet presence.',
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Meridian',
    description: 'Considered objects. Enduring design.',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: '/favicon.ico' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#141414' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${interVariable} ${sourceSerifVariable} ${interClassName} ${sourceSerifClassName}`.trim()}>
      <body className="min-h-dvh bg-paper text-ink-900 antialiased">
        <Providers>
          <SiteHeader />
          {children}
        </Providers>
      </body>
    </html>
  )
}
