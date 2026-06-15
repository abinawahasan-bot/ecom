import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BestSellers, type BestSellersTab } from './best-sellers'
import type { ProductCardProps } from '@/components/ui/product-card'

const products: ProductCardProps[] = [
  { id: 'p1', title: 'Vase', href: '/p/vase', images: [{ src: '/p1.jpg', alt: 'Vase' }], price: { amount: 120, currency: 'USD' } },
  { id: 'p2', title: 'Throw', href: '/p/throw', images: [{ src: '/p2.jpg', alt: 'Throw' }], price: { amount: 180, currency: 'USD' } },
  { id: 'p3', title: 'Bowl', href: '/p/bowl', images: [{ src: '/p3.jpg', alt: 'Bowl' }], price: { amount: 80, currency: 'USD' } },
]

const tabs: BestSellersTab[] = [
  { id: 'all', label: 'All', products },
  { id: 'home', label: 'Home', products: products.slice(0, 2) },
  { id: 'kitchen', label: 'Kitchen', products: products.slice(2) },
]

describe('BestSellers', () => {
  it('renders the title', () => {
    render(<BestSellers products={products} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Best sellers' })).toBeInTheDocument()
  })

  it('renders the eyebrow with TrendingUp icon prefix', () => {
    render(<BestSellers eyebrow="Top picks" products={products} />)
    expect(screen.getByText('Top picks')).toBeInTheDocument()
  })

  it('renders all products when no tabs are provided', () => {
    render(<BestSellers products={products} />)
    expect(screen.getByText('Vase')).toBeInTheDocument()
    expect(screen.getByText('Throw')).toBeInTheDocument()
    expect(screen.getByText('Bowl')).toBeInTheDocument()
  })

  it('shows rank badges by default', () => {
    render(<BestSellers products={products} />)
    expect(screen.getByText('#1')).toBeInTheDocument()
    expect(screen.getByText('#2')).toBeInTheDocument()
    expect(screen.getByText('#3')).toBeInTheDocument()
  })

  it('hides rank badges when showRank is false', () => {
    render(<BestSellers products={products} showRank={false} />)
    expect(screen.queryByText('#1')).not.toBeInTheDocument()
  })

  it('renders tabs when provided', () => {
    render(<BestSellers tabs={tabs} products={products} />)
    expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Kitchen' })).toBeInTheDocument()
  })

  it('first tab is selected by default', () => {
    render(<BestSellers tabs={tabs} products={products} />)
    const allTab = screen.getByRole('tab', { name: 'All' })
    expect(allTab).toHaveAttribute('aria-selected', 'true')
  })

  it('switches products when tab is clicked', async () => {
    const user = userEvent.setup()
    render(<BestSellers tabs={tabs} products={products} />)
    await user.click(screen.getByRole('tab', { name: 'Home' }))
    expect(screen.getByRole('tab', { name: 'Home' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Vase')).toBeInTheDocument()
    expect(screen.getByText('Throw')).toBeInTheDocument()
    expect(screen.queryByText('Bowl')).not.toBeInTheDocument()
  })

  it('applies column count classes', () => {
    render(<BestSellers products={products} columns={3} />)
    expect(screen.getByTestId('best-sellers').innerHTML).toMatch(/lg:grid-cols-3/)
  })

  it('applies theme=dark classes', () => {
    render(<BestSellers products={products} theme="dark" />)
    expect(screen.getByTestId('best-sellers').className).toMatch(/bg-ink-900/)
  })

  it('renders CTA when href is provided', () => {
    render(<BestSellers products={products} href="/best-sellers" />)
    const cta = screen.getByTestId('best-sellers-cta')
    expect(cta).toHaveAttribute('href', '/best-sellers')
  })

  it('hides CTA when href not provided', () => {
    render(<BestSellers products={products} />)
    expect(screen.queryByTestId('best-sellers-cta')).not.toBeInTheDocument()
  })

  it('uses id for the heading', () => {
    render(<BestSellers id="best" products={products} />)
    expect(document.getElementById('best')).toBeInTheDocument()
  })

  it('hides tabs when only one tab is provided', () => {
    const singleTab: BestSellersTab[] = [{ id: 'all', label: 'All', products }]
    render(<BestSellers tabs={singleTab} products={products} />)
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  })

  it('tabpanel has correct aria-labelledby', () => {
    render(<BestSellers tabs={tabs} products={products} />)
    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAttribute('aria-labelledby', 'tab-all')
  })
})
