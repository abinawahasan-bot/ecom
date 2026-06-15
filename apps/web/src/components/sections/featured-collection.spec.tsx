import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FeaturedCollection } from './featured-collection'
import type { ProductCardProps } from '@/components/ui/product-card'

const products: ProductCardProps[] = [
  {
    id: 'p1',
    title: 'Hand-thrown vase',
    href: '/p/vase',
    images: [{ src: '/p1.jpg', alt: 'Vase' }],
    price: { amount: 120, currency: 'USD' },
  },
  {
    id: 'p2',
    title: 'Linen throw',
    href: '/p/throw',
    images: [{ src: '/p2.jpg', alt: 'Throw' }],
    price: { amount: 180, currency: 'USD' },
  },
  {
    id: 'p3',
    title: 'Stone bowl',
    href: '/p/bowl',
    images: [{ src: '/p3.jpg', alt: 'Bowl' }],
    price: { amount: 80, currency: 'USD' },
  },
]

describe('FeaturedCollection', () => {
  it('renders the title as an h2', () => {
    render(<FeaturedCollection title="Quiet forms" products={products} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Quiet forms' })).toBeInTheDocument()
  })

  it('renders eyebrow when provided', () => {
    render(<FeaturedCollection eyebrow="New this week" title="X" products={products} />)
    expect(screen.getByText('New this week')).toBeInTheDocument()
  })

  it('renders description when provided', () => {
    render(
      <FeaturedCollection
        title="X"
        description="Objects to live with for a decade."
        products={products}
      />,
    )
    expect(screen.getByText('Objects to live with for a decade.')).toBeInTheDocument()
  })

  it('renders a CTA link when href is provided', () => {
    render(<FeaturedCollection title="X" href="/shop" hrefLabel="See all" products={products} />)
    const link = screen.getByTestId('featured-collection-cta')
    expect(link).toHaveAttribute('href', '/shop')
    expect(link).toHaveTextContent('See all')
  })

  it('hides CTA when href is not provided', () => {
    render(<FeaturedCollection title="X" products={products} />)
    expect(screen.queryByTestId('featured-collection-cta')).not.toBeInTheDocument()
  })

  it('renders all products', () => {
    render(<FeaturedCollection title="X" products={products} />)
    expect(screen.getByText('Hand-thrown vase')).toBeInTheDocument()
    expect(screen.getByText('Linen throw')).toBeInTheDocument()
    expect(screen.getByText('Stone bowl')).toBeInTheDocument()
  })

  it('applies columns=2 grid classes', () => {
    render(<FeaturedCollection title="X" products={products} columns={2} />)
    expect(screen.getByTestId('featured-collection').innerHTML).toMatch(/sm:grid-cols-2/)
  })

  it('applies columns=3 grid classes', () => {
    render(<FeaturedCollection title="X" products={products} columns={3} />)
    expect(screen.getByTestId('featured-collection').innerHTML).toMatch(/lg:grid-cols-3/)
  })

  it('applies columns=4 grid classes', () => {
    render(<FeaturedCollection title="X" products={products} columns={4} />)
    expect(screen.getByTestId('featured-collection').innerHTML).toMatch(/xl:grid-cols-4/)
  })

  it('applies theme=paper background', () => {
    render(<FeaturedCollection title="X" products={products} theme="paper" />)
    expect(screen.getByTestId('featured-collection').className).toMatch(/bg-paper-200/)
  })

  it('renders split layout with image link', () => {
    render(
      <FeaturedCollection
        title="X"
        products={products}
        layout="split"
        image={{ src: '/banner.jpg', alt: 'Banner' }}
        href="/shop"
      />,
    )
    expect(screen.getByTestId('featured-collection-image-link')).toBeInTheDocument()
  })

  it('uses id for heading and section reference', () => {
    render(<FeaturedCollection id="featured" title="X" products={products} />)
    const section = document.getElementById('featured')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('featured-title')
  })
})
