import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartDrawer } from './cart-drawer'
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

describe('CartDrawer', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders the default trigger button', () => {
    render(<CartDrawer />)
    expect(screen.getByRole('button', { name: /open shopping bag/i })).toBeInTheDocument()
  })

  it('uses custom trigger when provided', () => {
    render(<CartDrawer trigger={<button>Custom</button>} />)
    expect(screen.getByRole('button', { name: /custom/i })).toBeInTheDocument()
  })

  it('does not show count badge when cart is empty', () => {
    render(<CartDrawer />)
    expect(screen.queryByText(/items in bag/i)).toBeNull()
  })

  it('shows count badge when cart has items', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartDrawer />)
    expect(screen.getByText('6')).toBeInTheDocument()
  })

  it('opens drawer with empty state when clicked', async () => {
    const user = userEvent.setup()
    render(<CartDrawer />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText('Your bag is empty')).toBeInTheDocument()
  })

  it('opens drawer with items when clicked and items present', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText('Aura Cashmere Sweater')).toBeInTheDocument()
  })

  it('shows "free shipping on orders over" message when below threshold', async () => {
    act(() => {
      useCartStore.setState({
        items: [{ ...itemAt(4), price: { amount: 50, currency: 'USD' as const } }],
        hydrated: false,
      })
    })
    const user = userEvent.setup()
    render(<CartDrawer freeShippingThreshold={100} />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText(/free shipping on orders over/i)).toBeInTheDocument()
  })

  it('shows "you qualify" message when over threshold', async () => {
    act(() => {
      useCartStore.setState({
        items: sampleCartItems.map((item, i) => ({
          ...item,
          id: `cart-test-${i}`,
        })),
        hydrated: false,
      })
    })
    const user = userEvent.setup()
    render(<CartDrawer freeShippingThreshold={2} />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText(/you qualify for free shipping/i)).toBeInTheDocument()
  })

  it('renders subtotal inside drawer', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText('Subtotal')).toBeInTheDocument()
    expect(screen.getAllByText('$248').length).toBeGreaterThan(0)
  })

  it('renders default checkout link', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    const link = screen.getByRole('link', { name: /checkout/i })
    expect(link).toHaveAttribute('href', '/checkout')
  })

  it('uses custom checkoutHref', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer checkoutHref="/pay" />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    const link = screen.getByRole('link', { name: /checkout/i })
    expect(link).toHaveAttribute('href', '/pay')
  })

  it('renders view-bag button (drawer close) with default label', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText('View full bag')).toBeInTheDocument()
  })

  it('hides checkout button when showCheckoutButton=false', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer showCheckoutButton={false} />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.queryByRole('link', { name: /checkout/i })).toBeNull()
  })

  it('renders checkout button (not link) when onCheckout provided', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    let called = 0
    render(<CartDrawer onCheckout={() => (called += 1)} />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    const btn = screen.getByRole('button', { name: /checkout/i })
    await user.click(btn)
    expect(called).toBe(1)
  })

  it('uses custom checkoutLabel', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer checkoutLabel="Proceed" />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByRole('link', { name: /proceed/i })).toBeInTheDocument()
  })

  it('shows summary panel when showSummary=true', async () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartDrawer showSummary />)
    await user.click(screen.getByRole('button', { name: /open shopping bag/i }))
    expect(screen.getByText('Estimated total')).toBeInTheDocument()
  })

  it('controlled open=true opens on mount', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartDrawer open onOpenChange={() => {}} />)
    expect(screen.getByText('Aura Cashmere Sweater')).toBeInTheDocument()
  })

  it('defaultOpen=true opens on mount', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartDrawer defaultOpen />)
    expect(screen.getByText('Aura Cashmere Sweater')).toBeInTheDocument()
  })
})
