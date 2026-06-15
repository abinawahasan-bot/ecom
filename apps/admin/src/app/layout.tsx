import type { Metadata, Viewport } from 'next';
import Link from 'next/link';

import { Sidebar } from '@/components/layout/sidebar';

import './globals.css';

export const metadata: Metadata = {
  title: { default: 'ECOM Admin', template: '%s · Admin' },
  description: 'ECOM Admin',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/orders', label: 'Orders' },
  { href: '/products', label: 'Products' },
  { href: '/customers', label: 'Customers' },
  { href: '/inventory', label: 'Inventory' },
  { href: '/promotions', label: 'Promotions' },
  { href: '/content', label: 'Content' },
  { href: '/settings', label: 'Settings' },
] as const;

export default function AdminLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col">
        <header className="h-14 border-b border-border-subtle flex items-center px-6">
          <Link href="/" className="text-lg font-medium tracking-tight">
            ECOM · Admin
          </Link>
          <div className="ml-auto flex items-center gap-3 text-sm text-fg-tertiary">
            <span>admin@ecom</span>
            <span>·</span>
            <Link href="/api/auth/signout" className="hover:text-fg-primary">
              Sign out
            </Link>
          </div>
        </header>
        <div className="flex-1 flex">
          <Sidebar items={NAV} />
          <main id="main" className="flex-1 p-8 bg-bg-canvas">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
