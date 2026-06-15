import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CartEmpty } from './cart-empty'

describe('CartEmpty', () => {
  it('renders default title "Your bag is empty"', () => {
    render(<CartEmpty />)
    expect(screen.getByText('Your bag is empty')).toBeInTheDocument()
  })

  it('renders default message', () => {
    render(<CartEmpty />)
    expect(
      screen.getByText(/browse our latest arrivals and add a few favorites/i),
    ).toBeInTheDocument()
  })

  it('uses custom title', () => {
    render(<CartEmpty title="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('uses custom message', () => {
    render(<CartEmpty message="Please add items" />)
    expect(screen.getByText('Please add items')).toBeInTheDocument()
  })

  it('renders primary CTA with default href /shop', () => {
    render(<CartEmpty />)
    const link = screen.getByRole('link', { name: /start shopping/i })
    expect(link).toHaveAttribute('href', '/shop')
  })

  it('uses custom ctaHref and ctaLabel', () => {
    render(<CartEmpty ctaHref="/new" ctaLabel="Discover" />)
    const link = screen.getByRole('link', { name: /discover/i })
    expect(link).toHaveAttribute('href', '/new')
  })

  it('renders secondary CTA when provided', () => {
    render(<CartEmpty secondaryHref="/sale" secondaryLabel="Shop sale" />)
    const link = screen.getByRole('link', { name: /shop sale/i })
    expect(link).toHaveAttribute('href', '/sale')
  })

  it('hides secondary CTA when not provided', () => {
    render(<CartEmpty />)
    expect(screen.queryByRole('link', { name: /shop sale/i })).toBeNull()
  })

  it('hides secondary CTA when only label provided', () => {
    render(<CartEmpty secondaryLabel="Shop sale" />)
    expect(screen.queryByRole('link', { name: /shop sale/i })).toBeNull()
  })

  it('renders suggestion link by default', () => {
    render(<CartEmpty />)
    const link = screen.getByRole('link', { name: /view your wishlist/i })
    expect(link).toHaveAttribute('href', '/wishlist')
  })

  it('uses custom suggestionHref and suggestionLabel', () => {
    render(<CartEmpty suggestionHref="/favorites" suggestionLabel="See favorites" />)
    const link = screen.getByRole('link', { name: /see favorites/i })
    expect(link).toHaveAttribute('href', '/favorites')
  })

  it('hides suggestion when no href/label', () => {
    render(<CartEmpty suggestionHref="" suggestionLabel="" />)
    expect(screen.queryByRole('link', { name: /wishlist/i })).toBeNull()
  })

  it('has role="status"', () => {
    render(<CartEmpty />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('merges custom className', () => {
    const { container } = render(<CartEmpty className="custom-class" />)
    expect(container.firstChild).toHaveClass('custom-class')
  })
})
