import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddToCartButton } from './add-to-cart-button'
import { useCartStore } from './cart-store'
import { sampleCartItemInputs } from './sample-data'
import type { CartItemInput } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

function inputAt(index: number): CartItemInput {
  const item = sampleCartItemInputs[index]
  if (!item) throw new Error(`sampleCartItemInputs[${index}] missing`)
  return item
}

describe('AddToCartButton', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders default add label', () => {
    render(<AddToCartButton product={inputAt(0)} />)
    expect(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i })).toBeInTheDocument()
  })

  it('adds the product to the cart on click', async () => {
    const user = userEvent.setup()
    render(<AddToCartButton product={inputAt(0)} />)
    await user.click(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i }))
    expect(useCartStore.getState().items).toHaveLength(1)
  })

  it('uses custom add label', () => {
    render(<AddToCartButton product={inputAt(0)} addLabel="Buy now" />)
    expect(screen.getByText('Buy now')).toBeInTheDocument()
  })

  it('fires onAdd callback', async () => {
    const user = userEvent.setup()
    let called = 0
    render(
      <AddToCartButton
        product={inputAt(0)}
        quantity={3}
        onAdd={() => {
          called += 1
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i }))
    expect(called).toBe(1)
  })

  it('shows in-bag state when item already in cart', () => {
    act(() => {
      useCartStore.getState().add(inputAt(0))
    })
    render(<AddToCartButton product={inputAt(0)} />)
    expect(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i })).toBeInTheDocument()
    expect(screen.getByText('In bag')).toBeInTheDocument()
  })

  it('clicking in-bag state removes from cart and fires onRemove', async () => {
    act(() => {
      useCartStore.getState().add(inputAt(0))
    })
    const user = userEvent.setup()
    let removed = false
    render(
      <AddToCartButton
        product={inputAt(0)}
        onRemove={() => {
          removed = true
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove.*from bag/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
    expect(removed).toBe(true)
  })

  it('controlled mode does not mutate store', async () => {
    const user = userEvent.setup()
    let toggledTo: boolean | null = null
    render(
      <AddToCartButton
        product={inputAt(0)}
        inCart={false}
        onToggle={(_p, next) => {
          toggledTo = next
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
    expect(toggledTo).toBe(true)
  })

  it('disabled state', () => {
    render(<AddToCartButton product={inputAt(0)} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('out-of-stock product shows unavailable', () => {
    render(<AddToCartButton product={{ ...inputAt(0), inStock: false }} />)
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
  })

  it('icon variant renders icon button', () => {
    render(<AddToCartButton product={inputAt(0)} variant="icon" />)
    expect(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i })).toBeInTheDocument()
  })

  it('secondary variant renders outline', () => {
    render(<AddToCartButton product={inputAt(0)} variant="secondary" />)
    const btn = screen.getByRole('button', { name: /add aura cashmere sweater to bag/i })
    expect(btn.className).toMatch(/border/)
  })

  it('fires onAddSuccess when added', async () => {
    const user = userEvent.setup()
    let success = false
    render(
      <AddToCartButton
        product={inputAt(0)}
        onAddSuccess={() => {
          success = true
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /add aura cashmere sweater to bag/i }))
    expect(success).toBe(true)
  })
})
