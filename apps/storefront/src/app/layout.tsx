import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';

import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { SkipLink } from '@/components/a11y/skip-link';
import { I18nProvider } from '@/lib/i18n/context';
import { defaultLocale, supportedLocales } from '@/lib/i18n/config';
import { registerMessageCatalogs } from '@/lib/i18n/messages';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'ECOM',
    template: '%s · ECOM',
  },
  description: 'Refined essentials, considered design, made to last.',
  metadataBase: new URL(process.env['NEXT_PUBLIC_SITE_URL'] ?? 'http://localhost:3000'),
  applicationName: 'ECOM',
  formatDetection: { telephone: false, address: false, email: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    siteName: 'ECOM',
    locale: 'en_US',
    url: '/',
  },
  twitter: { card: 'summary_large_image', site: '@ecom' },
  alternates: {
    canonical: '/',
    languages: Object.fromEntries(supportedLocales.map((l) => [l, `/${l}`])),
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
};

registerMessageCatalogs();

export default function RootLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col">
        <I18nProvider initialLocale={defaultLocale}>
          <SkipLink />
          <Suspense>
            <SiteHeader />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
