import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NewArrivals } from './new-arrivals'
import type { ProductCardProps } from '@/components/ui/product-card'

const products: ProductCardProps[] = [
  { id: 'p1', title: 'Vase', href: '/p/vase', images: [{ src: '/p1.jpg', alt: 'Vase' }], price: { amount: 120, currency: 'USD' } },
  { id: 'p2', title: 'Throw', href: '/p/throw', images: [{ src: '/p2.jpg', alt: 'Throw' }], price: { amount: 180, currency: 'USD' } },
]

describe('NewArrivals', () => {
  it('renders the title', () => {
    render(<NewArrivals products={products} />)
    expect(screen.getByRole('heading', { level: 2, name: 'New arrivals' })).toBeInTheDocument()
  })

  it('renders the eyebrow', () => {
    render(<NewArrivals eyebrow="Just in" products={products} />)
    expect(screen.getByText('Just in')).toBeInTheDocument()
  })

  it('renders all products', () => {
    render(<NewArrivals products={products} />)
    expect(screen.getByText('Vase')).toBeInTheDocument()
    expect(screen.getByText('Throw')).toBeInTheDocument()
  })

  it('shows NEW badges on every product by default', () => {
    render(<NewArrivals products={products} />)
    expect(screen.getAllByText('New').length).toBeGreaterThanOrEqual(2)
  })

  it('hides NEW badges when showNewBadge is false', () => {
    render(<NewArrivals products={products} showNewBadge={false} />)
    expect(screen.queryByText('New')).not.toBeInTheDocument()
  })

  it('renders CTA when href is provided', () => {
    render(<NewArrivals products={products} href="/new" hrefLabel="See all new" />)
    const cta = screen.getByTestId('new-arrivals-cta')
    expect(cta).toHaveAttribute('href', '/new')
    expect(cta).toHaveTextContent('See all new')
  })

  it('hides CTA when href is not provided', () => {
    render(<NewArrivals products={products} />)
    expect(screen.queryByTestId('new-arrivals-cta')).not.toBeInTheDocument()
  })

  it('applies columns=4 grid classes', () => {
    render(<NewArrivals products={products} columns={4} />)
    expect(screen.getByTestId('new-arrivals').innerHTML).toMatch(/xl:grid-cols-4/)
  })

  it('applies theme=paper background', () => {
    render(<NewArrivals products={products} theme="paper" />)
    expect(screen.getByTestId('new-arrivals').className).toMatch(/bg-paper-200/)
  })

  it('uses id for the heading', () => {
    render(<NewArrivals id="new" products={products} />)
    const section = document.getElementById('new')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('new-title')
  })
})
