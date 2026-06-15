import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductCard } from './product-card'

const images = [
  { src: '/p1.jpg', alt: 'Vase front' },
  { src: '/p1-back.jpg', alt: 'Vase back' },
]

const baseProps = {
  id: 'p1',
  title: 'Hand-thrown vase',
  href: '/p/vase',
  images,
  price: { amount: 120, currency: 'USD' },
}

describe('ProductCard', () => {
  it('renders title and link', () => {
    render(<ProductCard {...baseProps} />)
    const links = screen.getAllByRole('link', { name: /hand-thrown vase/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', '/p/vase')
  })

  it('renders current price', () => {
    render(<ProductCard {...baseProps} />)
    expect(screen.getByText('$120')).toBeInTheDocument()
  })

  it('renders compareAtPrice when discounted', () => {
    render(
      <ProductCard
        {...baseProps}
        price={{ amount: 90, currency: 'USD' }}
        compareAtPrice={{ amount: 120, currency: 'USD' }}
      />,
    )
    expect(screen.getByText('$90')).toBeInTheDocument()
    expect(screen.getByText('$120')).toBeInTheDocument()
  })

  it('shows sale badge when compareAtPrice is higher than price', () => {
    render(
      <ProductCard
        {...baseProps}
        price={{ amount: 80, currency: 'USD' }}
        compareAtPrice={{ amount: 100, currency: 'USD' }}
      />,
    )
    expect(screen.getByText('Sale')).toBeInTheDocument()
  })

  it('does not show sale badge when no compareAtPrice', () => {
    render(<ProductCard {...baseProps} />)
    expect(screen.queryByText('Sale')).not.toBeInTheDocument()
  })

  it('shows out-of-stock badge when outOfStock is true', () => {
    render(<ProductCard {...baseProps} outOfStock />)
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument()
  })

  it('hides rating when not provided', () => {
    render(<ProductCard {...baseProps} />)
    expect(screen.queryByText(/out of 5/i)).not.toBeInTheDocument()
  })

  it('renders star rating when rating is provided', () => {
    render(<ProductCard {...baseProps} rating={{ value: 4.5, count: 10 }} />)
    expect(screen.getByText('(10)')).toBeInTheDocument()
    const ratingEl = screen.getByLabelText(/rated 4\.5 out of 5/i)
    expect(ratingEl).toBeInTheDocument()
  })

  it('renders color swatches when colors are provided', () => {
    render(
      <ProductCard
        {...baseProps}
        colors={[
          { label: 'Sand', value: '#dccdb4' },
          { label: 'Ink', value: '#1a1a1a' },
        ]}
      />,
    )
    expect(screen.getByLabelText('Sand')).toBeInTheDocument()
    expect(screen.getByLabelText('Ink')).toBeInTheDocument()
  })

  it('calls onColorChange when a swatch is clicked', async () => {
    const onColorChange = vi.fn()
    const user = userEvent.setup()
    render(
      <ProductCard
        {...baseProps}
        colors={[{ label: 'Sand', value: '#dccdb4' }]}
        onColorChange={onColorChange}
      />,
    )
    await user.click(screen.getByLabelText('Sand'))
    expect(onColorChange).toHaveBeenCalledWith('#dccdb4')
  })

  it('marks active swatch with aria-pressed', () => {
    render(
      <ProductCard
        {...baseProps}
        activeColor="#1a1a1a"
        colors={[
          { label: 'Sand', value: '#dccdb4' },
          { label: 'Ink', value: '#1a1a1a' },
        ]}
      />,
    )
    expect(screen.getByLabelText('Ink')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Sand')).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders quick-add button when onQuickAdd is provided', async () => {
    const onQuickAdd = vi.fn()
    const user = userEvent.setup()
    render(<ProductCard {...baseProps} onQuickAdd={onQuickAdd} />)
    await user.click(screen.getByRole('button', { name: /quick add/i }))
    expect(onQuickAdd).toHaveBeenCalled()
  })

  it('does not render quick-add when not provided', () => {
    render(<ProductCard {...baseProps} />)
    expect(screen.queryByRole('button', { name: /quick add/i })).not.toBeInTheDocument()
  })

  it('renders wishlist toggle when onToggleWishlist is provided', async () => {
    const onToggleWishlist = vi.fn()
    const user = userEvent.setup()
    render(<ProductCard {...baseProps} onToggleWishlist={onToggleWishlist} />)
    const wishlistBtn = screen.getByRole('button', { name: /wishlist/i })
    expect(wishlistBtn).toHaveAttribute('aria-pressed', 'false')
    await user.click(wishlistBtn)
    expect(onToggleWishlist).toHaveBeenCalled()
  })

  it('marks wishlist toggle as pressed when inWishlist is true', () => {
    render(<ProductCard {...baseProps} inWishlist onToggleWishlist={() => {}} />)
    expect(screen.getByRole('button', { name: /wishlist/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('does not render wishlist toggle when callback not provided', () => {
    render(<ProductCard {...baseProps} />)
    expect(screen.queryByRole('button', { name: /wishlist/i })).not.toBeInTheDocument()
  })

  it('uses imagePriority on first image', () => {
    render(<ProductCard {...baseProps} imagePriority />)
    const imgs = screen.getAllByRole('img')
    expect((imgs[0] as HTMLImageElement).getAttribute('loading')).toBe('eager')
  })

  it('renders custom badge when provided', () => {
    render(<ProductCard {...baseProps} badge={<span data-testid="badge">New</span>} />)
    expect(screen.getByTestId('badge')).toBeInTheDocument()
  })
})
