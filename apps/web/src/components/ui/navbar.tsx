'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Search, ShoppingBag, User, Menu, X, Heart, Globe, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface NavbarCategory {
  label: string
  href: string
  description?: string
  children?: NavbarCategory[]
}

export interface NavbarLocale {
  code: string
  label: string
  href?: string
}

export interface NavbarAccountLink {
  label: string
  href: string
  icon?: ReactNode
}

export interface NavbarProps {
  logo: ReactNode
  searchPlaceholder?: string
  onSearch?: (query: string) => void
  categories?: NavbarCategory[]
  accountHref?: string
  cartHref?: string
  cartCount?: number
  wishlistHref?: string
  wishlistCount?: number
  locales?: NavbarLocale[]
  currentLocale?: string
  onLocaleChange?: (code: string) => void
  accountLinks?: NavbarAccountLink[]
  activeHref?: string
  variant?: 'solid' | 'transparent'
  sticky?: boolean
  className?: string
  announcement?: ReactNode
}

export function Navbar({
  logo,
  searchPlaceholder = 'Search objects, makers, or stories…',
  onSearch,
  categories = [],
  accountHref = '/account',
  cartHref = '/cart',
  cartCount = 0,
  wishlistHref,
  wishlistCount,
  locales = [],
  currentLocale,
  onLocaleChange,
  accountLinks = [],
  activeHref,
  variant = 'solid',
  sticky = true,
  className,
  announcement,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [openCategory, setOpenCategory] = useState<string | null>(null)
  const [openLocale, setOpenLocale] = useState(false)
  const [openAccount, setOpenAccount] = useState(false)

  const baseClass = variant === 'transparent' ? 'bg-transparent text-ink-900' : 'bg-paper-50 text-ink-900 border-b border-stone-200'
  const stickyClass = sticky ? 'sticky top-0 z-40' : ''

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch?.(searchValue)
  }

  return (
    <header className={cn(baseClass, stickyClass, className)}>
      {announcement ? (
        <div className="border-b border-stone-200 bg-ink-900 text-paper-100">
          <div className="container flex h-8 items-center justify-center text-2xs uppercase tracking-widest">
            {announcement}
          </div>
        </div>
      ) : null}
      <div className="container flex h-16 items-center gap-4 lg:h-20">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-sm p-2 text-ink-900 hover:bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 lg:hidden"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <Link href="/" className="flex items-center gap-2 text-ink-900" aria-label="Home">
          {logo}
        </Link>
        <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex" aria-label="Primary">
          {categories.map(category => (
            <div
              key={category.label}
              className="relative"
              onMouseEnter={() => setOpenCategory(category.label)}
              onMouseLeave={() => setOpenCategory(null)}
            >
              {category.href ? (
                <Link
                  href={category.href}
                  aria-current={activeHref?.startsWith(category.href) ? 'page' : undefined}
                  className={cn(
                    'flex h-10 items-center gap-1 rounded-sm px-3 text-sm font-medium transition-colors hover:bg-paper-200',
                    activeHref?.startsWith(category.href) ? 'text-ink-900' : 'text-ink-700',
                  )}
                >
                  {category.label}
                  {category.children?.length ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  ) : null}
                </Link>
              ) : (
                <button
                  type="button"
                  aria-haspopup={category.children?.length ? 'menu' : undefined}
                  aria-expanded={category.children?.length ? openCategory === category.label : undefined}
                  className={cn(
                    'flex h-10 items-center gap-1 rounded-sm px-3 text-sm font-medium transition-colors hover:bg-paper-200',
                    'text-ink-700',
                  )}
                >
                  {category.label}
                  {category.children?.length ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  ) : null}
                </button>
              )}
              {category.children?.length && openCategory === category.label ? (
                <div className="absolute left-0 top-full z-30 w-64 rounded-sm border border-stone-200 bg-paper-50 p-2 shadow-lg">
                  {category.children.map(child => (
                    <Link
                      key={child.label}
                      href={child.href}
                      className="block rounded-sm px-3 py-2 text-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900"
                    >
                      <span className="block font-medium">{child.label}</span>
                      {child.description ? (
                        <span className="block text-xs text-ink-500">{child.description}</span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </nav>
        <form
          onSubmit={handleSearch}
          role="search"
          className="ml-auto hidden flex-1 max-w-md items-center gap-2 lg:flex"
        >
          <label htmlFor="navbar-search" className="sr-only">
            Search
          </label>
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input
              id="navbar-search"
              type="search"
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-sm border border-stone-300 bg-paper-50 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
            />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          {locales.length > 0 ? (
            <div className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setOpenLocale(v => !v)}
                aria-haspopup="menu"
                aria-expanded={openLocale}
                className="flex h-10 items-center gap-1.5 rounded-sm px-2.5 text-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                aria-label="Change language and region"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs uppercase tracking-wider">{currentLocale ?? locales[0]?.code}</span>
              </button>
              {openLocale ? (
                <ul
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-1 w-44 rounded-sm border border-stone-200 bg-paper-50 p-1 shadow-lg"
                  onMouseLeave={() => setOpenLocale(false)}
                >
                  {locales.map(locale => (
                    <li key={locale.code} role="none">
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={currentLocale === locale.code}
                        onClick={() => {
                          onLocaleChange?.(locale.code)
                          setOpenLocale(false)
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-sm px-3 py-1.5 text-sm transition-colors hover:bg-paper-200',
                          currentLocale === locale.code ? 'font-medium text-ink-900' : 'text-ink-700',
                        )}
                      >
                        {locale.label}
                        {currentLocale === locale.code ? (
                          <span className="text-2xs uppercase tracking-wider text-ink-500">Current</span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          {wishlistHref ? (
            <Link
              href={wishlistHref}
              aria-label={wishlistCount ? `Wishlist, ${wishlistCount} items` : 'Wishlist'}
              className="relative hidden h-10 w-10 items-center justify-center rounded-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 lg:flex"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {wishlistCount ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink-900 px-1 text-2xs font-medium text-paper-50">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
          ) : null}
          <div
            className="relative hidden lg:block"
            onMouseEnter={() => setOpenAccount(true)}
            onMouseLeave={() => setOpenAccount(false)}
          >
            <Link
              href={accountHref}
              aria-label="Account"
              className="flex h-10 w-10 items-center justify-center rounded-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>
            {accountLinks.length > 0 && openAccount ? (
              <ul
                role="menu"
                className="absolute right-0 top-full z-30 w-56 rounded-sm border border-stone-200 bg-paper-50 p-1 shadow-lg"
              >
                {accountLinks.map(link => (
                  <li key={link.label} role="none">
                    <Link
                      href={link.href}
                      role="menuitem"
                      className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900"
                    >
                      {link.icon ? <span aria-hidden="true">{link.icon}</span> : null}
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <Link
            href={cartHref}
            aria-label={cartCount ? `Cart, ${cartCount} items` : 'Cart'}
            className="relative ml-1 flex h-10 items-center gap-1.5 rounded-sm px-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span className="hidden xl:inline">Cart</span>
            {cartCount ? (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-ink-900 px-1 text-2xs font-medium text-paper-50">
                {cartCount}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            className="absolute inset-0 bg-ink-900/60 backdrop-blur-sm"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex h-full w-full max-w-sm flex-col bg-paper-50 shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-stone-200 px-6">
              <span className="font-serif text-lg text-ink-900">Menu</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-sm p-2 text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSearch} role="search" className="border-b border-stone-200 px-6 py-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={e => setSearchValue(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-10 w-full rounded-sm border border-stone-300 bg-paper-50 pl-9 pr-3 text-sm focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                />
              </div>
            </form>
            <nav className="flex-1 overflow-y-auto px-2 py-2" aria-label="Mobile">
              {categories.map(category =>
                category.href ? (
                  <Link
                    key={category.label}
                    href={category.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={activeHref?.startsWith(category.href) ? 'page' : undefined}
                    className={cn(
                      'block rounded-sm px-4 py-3 text-sm font-medium transition-colors hover:bg-paper-200',
                      activeHref?.startsWith(category.href) ? 'text-ink-900' : 'text-ink-700',
                    )}
                  >
                    {category.label}
                  </Link>
                ) : (
                  <button
                    key={category.label}
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-sm px-4 py-3 text-left text-sm font-medium text-ink-700 transition-colors hover:bg-paper-200"
                  >
                    {category.label}
                  </button>
                ),
              )}
              <div className="my-2 border-t border-stone-200" />
              <Link href={accountHref} onClick={() => setMobileOpen(false)} className="block rounded-sm px-4 py-3 text-sm font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900">
                Account
              </Link>
              {wishlistHref ? (
                <Link href={wishlistHref} onClick={() => setMobileOpen(false)} className="block rounded-sm px-4 py-3 text-sm font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900">
                  Wishlist
                </Link>
              ) : null}
              <Link href={cartHref} onClick={() => setMobileOpen(false)} className="block rounded-sm px-4 py-3 text-sm font-medium text-ink-700 hover:bg-paper-200 hover:text-ink-900">
                Cart{cartCount ? ` (${cartCount})` : ''}
              </Link>
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  )
}
