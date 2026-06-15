import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SeasonalCollection } from './seasonal-collection'
import type { ProductCardProps } from '@/components/ui/product-card'

const products: ProductCardProps[] = [
  { id: 'p1', title: 'Linen throw', href: '/p/throw', images: [{ src: '/p1.jpg', alt: 'Throw' }], price: { amount: 180, currency: 'USD' } },
  { id: 'p2', title: 'Wool blanket', href: '/p/blanket', images: [{ src: '/p2.jpg', alt: 'Blanket' }], price: { amount: 220, currency: 'USD' } },
  { id: 'p3', title: 'Stone bowl', href: '/p/bowl', images: [{ src: '/p3.jpg', alt: 'Bowl' }], price: { amount: 80, currency: 'USD' } },
]

describe('SeasonalCollection', () => {
  it('renders the title as an h2', () => {
    render(<SeasonalCollection season="Winter" title="A quieter season" image={{ src: '/banner.jpg', alt: 'Banner' }} products={products} />)
    expect(screen.getByRole('heading', { level: 2, name: 'A quieter season' })).toBeInTheDocument()
  })

  it('renders the season label', () => {
    render(<SeasonalCollection season="Winter 2026" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} />)
    expect(screen.getByTestId('seasonal-collection-season')).toHaveTextContent('Winter 2026')
  })

  it('renders subtitle when provided', () => {
    render(<SeasonalCollection season="Winter" title="A quieter season" subtitle="Made for slow days" image={{ src: '/b.jpg', alt: 'B' }} products={products} />)
    const h2 = screen.getByRole('heading', { level: 2 })
    expect(h2.textContent).toContain('A quieter season')
    expect(h2.textContent).toContain('Made for slow days')
  })

  it('renders body when provided', () => {
    render(
      <SeasonalCollection
        season="Winter"
        title="X"
        body="A small collection of objects for the colder months."
        image={{ src: '/b.jpg', alt: 'B' }}
        products={products}
      />,
    )
    expect(screen.getByText('A small collection of objects for the colder months.')).toBeInTheDocument()
  })

  it('formats date range with start and end', () => {
    render(
      <SeasonalCollection
        season="Winter"
        title="X"
        image={{ src: '/b.jpg', alt: 'B' }}
        products={products}
        startsAt="2026-12-01T00:00:00Z"
        endsAt="2026-12-31T00:00:00Z"
      />,
    )
    expect(screen.getByText(/December/i)).toBeInTheDocument()
  })

  it('hides date range when not provided', () => {
    render(
      <SeasonalCollection season="Winter" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} />,
    )
    expect(screen.queryByText(/2026/)).not.toBeInTheDocument()
  })

  it('renders image with alt text', () => {
    render(<SeasonalCollection season="Winter" title="X" image={{ src: '/b.jpg', alt: 'Hand-loomed textiles on a wood surface' }} products={products} />)
    expect(screen.getByAltText('Hand-loomed textiles on a wood surface')).toBeInTheDocument()
  })

  it('applies imageSide=left order', () => {
    const { container } = render(
      <SeasonalCollection
        season="Winter"
        title="X"
        image={{ src: '/b.jpg', alt: 'B' }}
        products={products}
        imageSide="left"
      />,
    )
    expect(container.innerHTML).toMatch(/lg:order-1/)
  })

  it('limits products shown to 4 even if more provided', () => {
    const many: ProductCardProps[] = [
      ...products,
      { id: 'p4', title: 'P4', href: '/p4', images: [{ src: '/p4.jpg', alt: 'P4' }], price: { amount: 1, currency: 'USD' } },
      { id: 'p5', title: 'P5', href: '/p5', images: [{ src: '/p5.jpg', alt: 'P5' }], price: { amount: 2, currency: 'USD' } },
    ]
    render(<SeasonalCollection season="Winter" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={many} />)
    expect(screen.getByText('Linen throw')).toBeInTheDocument()
    expect(screen.getByText('P4')).toBeInTheDocument()
    expect(screen.queryByText('P5')).not.toBeInTheDocument()
  })

  it('renders CTA with href', () => {
    render(
      <SeasonalCollection
        season="Winter"
        title="X"
        image={{ src: '/b.jpg', alt: 'B' }}
        products={products}
        href="/winter"
        ctaLabel="Shop winter"
      />,
    )
    const cta = screen.getByTestId('seasonal-collection-cta')
    expect(cta).toHaveAttribute('href', '/winter')
    expect(cta).toHaveTextContent('Shop winter')
  })

  it('hides CTA when href is not provided', () => {
    render(<SeasonalCollection season="Winter" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} />)
    expect(screen.queryByTestId('seasonal-collection-cta')).not.toBeInTheDocument()
  })

  it('applies theme=autumn background', () => {
    render(<SeasonalCollection season="Autumn" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} theme="autumn" />)
    expect(screen.getByTestId('seasonal-collection').className).toMatch(/f4ece1/)
  })

  it('applies theme=dark background', () => {
    render(<SeasonalCollection season="Winter" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} theme="dark" />)
    expect(screen.getByTestId('seasonal-collection').className).toMatch(/bg-ink-900/)
  })

  it('uses id for the heading', () => {
    render(<SeasonalCollection id="winter" season="Winter" title="X" image={{ src: '/b.jpg', alt: 'B' }} products={products} />)
    const section = document.getElementById('winter')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('winter-title')
  })
})
