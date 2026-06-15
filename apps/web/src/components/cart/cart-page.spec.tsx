import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartPage } from './cart-page'
import { useCartStore } from './cart-store'
import { sampleCartItems } from './sample-data'
import type { CartItem } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function itemAt(index: number): CartItem {
  const item = sampleCartItems[index]
  if (!item) throw new Error(`sampleCartItems[${index}] missing`)
  return item
}

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

describe('CartPage', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders empty state when cart is empty', () => {
    render(<CartPage title="Your bag is empty" />)
    expect(screen.getByText('Your bag is empty')).toBeInTheDocument()
  })

  it('uses custom empty title', () => {
    render(<CartPage title="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('uses custom empty message', () => {
    render(<CartPage emptyMessage="Please add items" />)
    expect(screen.getByText('Please add items')).toBeInTheDocument()
  })

  it('uses custom empty CTA href and label', () => {
    render(<CartPage ctaHref="/new" ctaLabel="Browse" />)
    const link = screen.getByRole('link', { name: /browse/i })
    expect(link).toHaveAttribute('href', '/new')
  })

  it('renders eyebrow, title, subtitle when items present', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartPage />)
    expect(screen.getByText('Bag')).toBeInTheDocument()
    expect(screen.getByText('Your bag')).toBeInTheDocument()
    expect(
      screen.getByText(/review your items and proceed to checkout/i),
    ).toBeInTheDocument()
  })

  it('uses custom title and subtitle', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartPage title="My Cart" subtitle="A nice subtitle" />)
    expect(screen.getByText('My Cart')).toBeInTheDocument()
    expect(screen.getByText('A nice subtitle')).toBeInTheDocument()
  })

  it('renders all items as line items', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.getByText('Aura Cashmere Sweater')).toBeInTheDocument()
    expect(screen.getByText('Meridian Long Trench')).toBeInTheDocument()
    expect(screen.getByText('Stratus Leather Sneaker')).toBeInTheDocument()
    expect(screen.getByText('Linen Camp Shirt')).toBeInTheDocument()
    expect(screen.getByText('Italian Leather Belt')).toBeInTheDocument()
  })

  it('renders summary panel', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.getByText('Order summary')).toBeInTheDocument()
    expect(screen.getByText('Estimated total')).toBeInTheDocument()
  })

  it('renders select-all checkbox when showSelectAll=true', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.getByRole('checkbox', { name: /select all items/i })).toBeInTheDocument()
  })

  it('hides select-all when showSelectAll=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage showSelectAll={false} />)
    expect(screen.queryByRole('checkbox', { name: /select all items/i })).toBeNull()
  })

  it('selecting all toggles "Deselect all" label', async () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartPage />)
    const checkbox = screen.getByRole('checkbox', { name: /select all items/i })
    await user.click(checkbox)
    expect(screen.getByText('Deselect all')).toBeInTheDocument()
  })

  it('bulk-remove button is hidden when no items selected', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.queryByText(/^Remove \d/)).toBeNull()
  })

  it('hides bulk-remove when showBulkRemove=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage showBulkRemove={false} />)
    expect(screen.queryByText(/^Remove \d/)).toBeNull()
  })

  it('selecting items updates bulk-remove count', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartPage />)
    const checkbox = screen.getByRole('checkbox', { name: /select aura cashmere sweater/i })
    await user.click(checkbox)
    expect(screen.getByText(/^Remove 1$/)).toBeInTheDocument()
  })

  it('bulk-remove with confirm opens modal', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartPage />)
    const checkbox = screen.getByRole('checkbox', { name: /select aura cashmere sweater/i })
    await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: /remove 1 selected/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('confirming bulk-remove removes from cart', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0), itemAt(1)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartPage />)
    const checkbox = screen.getByRole('checkbox', { name: /select aura cashmere sweater/i })
    await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: /remove 1 selected/i }))
    await user.click(screen.getByRole('button', { name: /^remove$/i }))
    expect(useCartStore.getState().items).toHaveLength(1)
  })

  it('fires onBulkRemove callback', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0), itemAt(1)], hydrated: false })
    })
    const user = userEvent.setup()
    let captured: string[] = []
    render(<CartPage onBulkRemove={xs => (captured = xs)} />)
    const checkbox = screen.getByRole('checkbox', { name: /select aura cashmere sweater/i })
    await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: /remove 1 selected/i }))
    await user.click(screen.getByRole('button', { name: /^remove$/i }))
    expect(captured).toHaveLength(1)
  })

  it('clear-bag button clears the cart', async () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartPage onClearAll={() => {}} />)
    await user.click(screen.getByRole('button', { name: /clear bag/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('fires onClearAll callback', async () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    const user = userEvent.setup()
    let called = 0
    render(<CartPage onClearAll={() => (called += 1)} />)
    await user.click(screen.getByRole('button', { name: /clear bag/i }))
    expect(called).toBe(1)
  })

  it('hides clear-bag when onClearAll not provided', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.queryByRole('button', { name: /clear bag/i })).toBeNull()
  })

  it('renders custom checkoutLabel', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage checkoutLabel="Proceed to payment" />)
    expect(screen.getByText('Proceed to payment')).toBeInTheDocument()
  })

  it('passes checkoutHref to summary', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage checkoutHref="/pay" />)
    const link = screen.getByRole('link', { name: /secure checkout/i })
    expect(link).toHaveAttribute('href', '/pay')
  })

  it('renders promo code input on summary', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage />)
    expect(screen.getByLabelText(/promo code/i)).toBeInTheDocument()
  })

  it('uses initialItems when provided instead of store', () => {
    render(<CartPage initialItems={[itemAt(0)]} />)
    expect(screen.getByText('Aura Cashmere Sweater')).toBeInTheDocument()
  })

  it('shows move-to-wishlist when showMoveToWishlist=true', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartPage onMoveToWishlist={() => {}} />)
    expect(
      screen.getByRole('button', { name: /move aura cashmere sweater to wishlist/i }),
    ).toBeInTheDocument()
  })

  it('fires onMoveToWishlist callback', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    let captured = ''
    render(<CartPage onMoveToWishlist={id => (captured = id)} />)
    await user.click(
      screen.getByRole('button', { name: /move aura cashmere sweater to wishlist/i }),
    )
    expect(captured).toBe(itemAt(0).id)
  })
})
