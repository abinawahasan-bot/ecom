import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WishlistEmpty } from './wishlist-empty'

describe('WishlistEmpty', () => {
  it('renders default title and message', () => {
    render(<WishlistEmpty />)
    expect(screen.getByRole('heading', { name: /wishlist is empty/i })).toBeInTheDocument()
    expect(screen.getByText(/save the pieces you love/i)).toBeInTheDocument()
  })

  it('renders custom title and message', () => {
    render(<WishlistEmpty title="No saved items" message="Add some." />)
    expect(screen.getByRole('heading', { name: /no saved items/i })).toBeInTheDocument()
    expect(screen.getByText(/add some\./i)).toBeInTheDocument()
  })

  it('renders the primary CTA', () => {
    render(<WishlistEmpty ctaHref="/shop" ctaLabel="Browse now" />)
    const cta = screen.getByRole('link', { name: /browse now/i })
    expect(cta).toHaveAttribute('href', '/shop')
  })

  it('renders the secondary CTA when provided', () => {
    render(<WishlistEmpty secondaryHref="/sale" secondaryLabel="Sale" />)
    const cta = screen.getByRole('link', { name: /sale/i })
    expect(cta).toHaveAttribute('href', '/sale')
  })

  it('hides the secondary CTA when not provided', () => {
    render(<WishlistEmpty />)
    expect(screen.queryByRole('link', { name: /^sale$/i })).not.toBeInTheDocument()
  })

  it('renders the suggestion link', () => {
    render(<WishlistEmpty suggestionHref="/new" suggestionLabel="new arrivals" />)
    const link = screen.getByRole('link', { name: /new arrivals/i })
    expect(link).toHaveAttribute('href', '/new')
  })

  it('uses role="status" for assistive tech', () => {
    render(<WishlistEmpty />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
