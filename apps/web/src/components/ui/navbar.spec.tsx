import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Navbar, type NavbarCategory, type NavbarAccountLink } from './navbar'

const categories: NavbarCategory[] = [
  {
    label: 'Shop',
    href: '/shop',
    children: [
      { label: 'All', href: '/shop' },
      { label: 'New arrivals', href: '/shop/new' },
    ],
  },
  { label: 'Editorial', href: '/editorial' },
  { label: 'Stores', href: '/stores' },
]

const accountLinks: NavbarAccountLink[] = [
  { label: 'Profile', href: '/account' },
  { label: 'Orders', href: '/account/orders' },
]

describe('Navbar', () => {
  it('renders logo, search, and primary links', () => {
    render(<Navbar logo={<span>MERIDIAN</span>} categories={categories} />)
    expect(screen.getByText('MERIDIAN')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument()
    expect(screen.getByText('Editorial')).toBeInTheDocument()
    expect(screen.getByText('Stores')).toBeInTheDocument()
  })

  it('calls onSearch when the search form is submitted', async () => {
    const onSearch = vi.fn()
    const user = userEvent.setup()
    render(<Navbar logo={<span>M</span>} onSearch={onSearch} />)
    await user.type(screen.getByRole('searchbox'), 'ceramic')
    await user.keyboard('{Enter}')
    expect(onSearch).toHaveBeenCalledWith('ceramic')
  })

  it('shows cart count', () => {
    render(<Navbar logo={<span>M</span>} cartCount={3} />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('shows wishlist count when wishlistHref is provided', () => {
    render(<Navbar logo={<span>M</span>} wishlistHref="/wishlist" wishlistCount={5} />)
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it('hides wishlist button when wishlistHref is not provided', () => {
    render(<Navbar logo={<span>M</span>} />)
    expect(screen.queryByLabelText(/wishlist/i)).not.toBeInTheDocument()
  })

  it('renders account link with href', () => {
    render(<Navbar logo={<span>M</span>} accountHref="/account" />)
    const accountLink = screen.getByLabelText(/account/i)
    expect(accountLink).toHaveAttribute('href', '/account')
  })

  it('opens account dropdown on click and shows account links', async () => {
    const user = userEvent.setup()
    render(<Navbar logo={<span>M</span>} accountLinks={accountLinks} />)
    const accountLink = screen.getByLabelText(/account/i)
    await user.click(accountLink)
    expect(await screen.findByText('Profile')).toBeInTheDocument()
    expect(screen.getByText('Orders')).toBeInTheDocument()
  })

  it('opens category dropdown on hover and shows children', async () => {
    const user = userEvent.setup()
    render(<Navbar logo={<span>M</span>} categories={categories} />)
    const shop = screen.getByText('Shop')
    await user.hover(shop)
    expect(await screen.findByText('All')).toBeInTheDocument()
    expect(screen.getByText('New arrivals')).toBeInTheDocument()
  })

  it('applies active link styling when activeHref matches', () => {
    render(
      <Navbar
        logo={<span>M</span>}
        categories={categories}
        activeHref="/editorial"
      />,
    )
    const editorialLink = screen.getByText('Editorial').closest('a')
    expect(editorialLink?.className).toMatch(/underline|font-semibold|text-ink-900/)
  })

  it('applies variant=transparent class', () => {
    const { container } = render(
      <Navbar logo={<span>M</span>} variant="transparent" />,
    )
    const header = container.querySelector('header')
    expect(header?.className).toMatch(/bg-transparent/)
  })

  it('renders announcement bar when announcement is provided', () => {
    render(
      <Navbar logo={<span>M</span>} announcement="Free shipping on orders over $100" />,
    )
    expect(screen.getByText('Free shipping on orders over $100')).toBeInTheDocument()
  })

  it('applies sticky class when sticky is true', () => {
    const { container } = render(<Navbar logo={<span>M</span>} sticky />)
    const header = container.querySelector('header')
    expect(header?.className).toMatch(/sticky/)
  })

  it('does not apply sticky class when sticky is false', () => {
    const { container } = render(<Navbar logo={<span>M</span>} sticky={false} />)
    const header = container.querySelector('header')
    expect(header?.className).not.toMatch(/sticky/)
  })

  it('renders mobile menu toggle', () => {
    render(<Navbar logo={<span>M</span>} categories={categories} />)
    const toggle = screen.getByLabelText(/open menu|menu/i)
    expect(toggle).toBeInTheDocument()
  })

  it('opens mobile drawer when toggle is clicked', async () => {
    const user = userEvent.setup()
    render(<Navbar logo={<span>M</span>} categories={categories} />)
    const toggle = screen.getByLabelText(/open menu|menu/i)
    await user.click(toggle)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Shop')).toBeInTheDocument()
  })

  it('renders locale switcher when locales are provided', async () => {
    const user = userEvent.setup()
    const locales = [
      { code: 'en', label: 'EN' },
      { code: 'fr', label: 'FR' },
    ]
    render(<Navbar logo={<span>MERIDIAN</span>} locales={locales} currentLocale="en" />)
    expect(screen.getByText('en')).toBeInTheDocument()
    await user.click(screen.getByLabelText(/change language/i))
    expect(screen.getByText('FR')).toBeInTheDocument()
  })

  it('calls onLocaleChange when a locale is selected', async () => {
    const onLocaleChange = vi.fn()
    const user = userEvent.setup()
    const locales = [
      { code: 'en', label: 'EN' },
      { code: 'fr', label: 'FR' },
    ]
    render(
      <Navbar
        logo={<span>MERIDIAN</span>}
        locales={locales}
        currentLocale="en"
        onLocaleChange={onLocaleChange}
      />,
    )
    await user.click(screen.getByLabelText(/change language/i))
    const fr = await screen.findByText('FR')
    await user.click(fr)
    expect(onLocaleChange).toHaveBeenCalledWith('fr')
  })
})
