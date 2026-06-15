'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useTranslator } from '@/lib/i18n/context';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { key: 'nav.shop', href: '/products' },
  { key: 'nav.wishlist', href: '/wishlist' },
  { key: 'nav.account', href: '/account' },
] as const;

export function SiteHeader(): React.ReactElement {
  const t = useTranslator();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-sticky bg-bg-canvas/80 backdrop-blur-md border-b border-border-subtle">
      <div className="container-page">
        <div className="flex items-center justify-between h-[var(--header-height)]">
          <Link
            href="/"
            className="text-xl font-display font-medium tracking-tight"
            aria-label={t.t('nav.home')}
          >
            ECOM
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <Link key={item.key} href={item.href} className="nav-link text-sm">
                {t.t(item.key)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/search"
              className="btn-tertiary"
              aria-label={t.t('search.placeholder')}
            >
              <SearchIcon className="w-5 h-5" />
            </Link>
            <Link
              href="/account"
              className="btn-tertiary hidden sm:inline-flex"
              aria-label={t.t('nav.account')}
            >
              <UserIcon className="w-5 h-5" />
            </Link>
            <Link
              href="/cart"
              className="btn-tertiary relative"
              aria-label={t.t('nav.cart')}
            >
              <BagIcon className="w-5 h-5" />
            </Link>
            <button
              type="button"
              className="md:hidden btn-tertiary"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label="Toggle menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          id="mobile-nav"
          className={cn(
            'md:hidden overflow-hidden transition-[grid-template-rows] duration-base',
            open ? 'grid grid-rows-[1fr]' : 'grid grid-rows-[0fr]',
          )}
        >
          <div className="min-h-0">
            <nav aria-label="Mobile" className="py-4 flex flex-col gap-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className="py-2 text-base"
                  onClick={() => setOpen(false)}
                >
                  {t.t(item.key)}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

function SearchIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function UserIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

function BagIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8V6a3 3 0 1 1 6 0v2" />
    </svg>
  );
}

function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}
