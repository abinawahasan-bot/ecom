import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartLineItem } from './cart-line-item'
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

describe('CartLineItem', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders product name and brand', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    expect(screen.getByText(item.name)).toBeInTheDocument()
    expect(screen.getByText(item.brand)).toBeInTheDocument()
  })

  it('renders unit price', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    expect(screen.getAllByText('$248').length).toBeGreaterThan(0)
  })

  it('renders line total = unit price * quantity', () => {
    const item = itemAt(3)
    const total = item.price.amount * item.quantity
    expect(total).toBe(330)
    render(<CartLineItem item={item} />)
    expect(screen.getByText('$330')).toBeInTheDocument()
  })

  it('renders compareAtPrice as line-through when on sale', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    const compare = screen.getByText('$295')
    expect(compare).toBeInTheDocument()
    expect(compare.className).toMatch(/line-through/)
  })

  it('does not render compareAtPrice when not on sale', () => {
    const item = itemAt(1)
    expect(item.compareAtPrice).toBeUndefined()
    render(<CartLineItem item={item} />)
    const matches = screen.queryAllByText('$595')
    expect(matches.length).toBeGreaterThan(0)
    const lineThrough = matches.find(el => el.className.includes('line-through'))
    expect(lineThrough).toBeUndefined()
  })

  it('does not crash on item with vendor', () => {
    const item = itemAt(4)
    expect(item.vendor).toBe('Milano Atelier')
    render(<CartLineItem item={item} />)
    expect(screen.getByText(item.name)).toBeInTheDocument()
  })

  it('renders low-stock badge when lowStock', () => {
    const item = itemAt(2)
    expect(item.lowStock).toBe(true)
    render(<CartLineItem item={item} />)
    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument()
  })

  it('renders out-of-stock badge when inStock=false', () => {
    const item = itemAt(4)
    expect(item.inStock).toBe(false)
    render(<CartLineItem item={item} />)
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument()
  })

  it('renders in-stock badge when in stock and not low stock', () => {
    const item = itemAt(0)
    expect(item.inStock).toBe(true)
    expect(item.lowStock).toBeFalsy()
    render(<CartLineItem item={item} />)
    expect(screen.getByText(/in stock/i)).toBeInTheDocument()
  })

  it('calls onSelectionChange when checkbox toggled', async () => {
    const item = itemAt(0)
    let selected = false
    const user = userEvent.setup()
    render(
      <CartLineItem
        item={item}
        selectable
        onSelectionChange={val => {
          selected = val
        }}
      />,
    )
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(selected).toBe(true)
  })

  it('selectable checkbox reflects checked prop', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} selectable selected={true} onSelectionChange={() => {}} />)
    expect(screen.getByRole('checkbox')).toBeChecked()
  })

  it('does not render checkbox when not selectable', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('removes item from cart when remove button clicked', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(<CartLineItem item={item} />)
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('fires onRemove callback', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    let captured = ''
    render(
      <CartLineItem
        item={item}
        onRemove={id => {
          captured = id
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    expect(captured).toBe(item.id)
  })

  it('move-to-wishlist button calls onMoveToWishlist', async () => {
    const item = itemAt(0)
    const user = userEvent.setup()
    let captured = ''
    render(
      <CartLineItem
        item={item}
        onMoveToWishlist={id => {
          captured = id
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /move aura cashmere sweater to wishlist/i }))
    expect(captured).toBe(item.id)
  })

  it('hides move-to-wishlist when showMoveToWishlist=false', () => {
    const item = itemAt(0)
    render(
      <CartLineItem
        item={item}
        showMoveToWishlist={false}
        onMoveToWishlist={() => {}}
      />,
    )
    expect(screen.queryByRole('button', { name: /move aura cashmere sweater to wishlist/i })).toBeNull()
  })

  it('hides remove when showRemove=false', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} showRemove={false} />)
    expect(screen.queryByRole('button', { name: /remove aura cashmere sweater from bag/i })).toBeNull()
  })

  it('compact layout renders', () => {
    const item = itemAt(0)
    const { container } = render(<CartLineItem item={item} layout="compact" />)
    expect(container.firstChild).not.toBeNull()
  })

  it('uses item.href for the product link', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    const links = screen.getAllByRole('link')
    expect(links.some(l => l.getAttribute('href') === item.href)).toBe(true)
  })

  it('image alt text is from item', () => {
    const item = itemAt(0)
    render(<CartLineItem item={item} />)
    const img = screen.getByRole('img', { name: /aura cashmere sweater/i })
    expect(img).toBeInTheDocument()
  })
})
