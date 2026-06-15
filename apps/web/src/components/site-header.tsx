'use client'

import { Navbar } from '@/components/ui/navbar'
import { useCartStore } from '@/components/cart/cart-store'
import { useSession } from '@/lib/auth/use-auth'
import type { NavbarCategory, NavbarAccountLink } from '@/components/ui/navbar'

const SHOP_CATEGORIES: NavbarCategory[] = [
  { label: 'All Objects', href: '/shop' },
  { label: 'Knitwear', href: '/shop?category=knitwear' },
  { label: 'Outerwear', href: '/shop?category=outerwear' },
  { label: 'Tees', href: '/shop?category=tees' },
  { label: 'Shirts', href: '/shop?category=shirts' },
  { label: 'Trousers', href: '/shop?category=trousers' },
]

export function SiteHeader() {
  const cartCount = useCartStore(s => s.items.length)
  const { user, isAuthenticated } = useSession()

  const accountLinks: NavbarAccountLink[] = [
    ...(isAuthenticated ? [{ label: 'Account', href: '/account' }] : []),
    ...(isAuthenticated && user?.roles.some(r => ['admin', 'super_admin', 'manager', 'staff'].includes(r))
      ? [{ label: 'Admin', href: '/admin' }]
      : []),
    ...(isAuthenticated
      ? [{ label: 'Sign out', href: '/login' }]
      : [{ label: 'Sign in', href: '/login' }, { label: 'Create account', href: '/signup' }]),
  ]

  return (
    <Navbar
      logo={<span className="font-serif text-xl tracking-tight">MERIDIAN</span>}
      categories={SHOP_CATEGORIES}
      accountHref={isAuthenticated ? '/account' : '/login'}
      cartHref="/cart"
      cartCount={cartCount}
      accountLinks={accountLinks}
    />
  )
}
