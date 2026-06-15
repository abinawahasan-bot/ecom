import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UpdateCartItem } from './update-cart-item'
import { useCartStore } from './cart-store'
import { sampleCartItems } from './sample-data'
import type { CartItem } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

function itemAt(index: number): CartItem {
  const item = sampleCartItems[index]
  if (!item) throw new Error(`sampleCartItems[${index}] missing`)
  return item
}

function currentQuantity(): number {
  const items = useCartStore.getState().items
  const first = items[0]
  if (!first) throw new Error('expected first item')
  return first.quantity
}

function currentVariantId(): string {
  const items = useCartStore.getState().items
  const first = items[0]
  if (!first) throw new Error('expected first item')
  return first.variantId
}

describe('UpdateCartItem', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders quantity stepper with current value', () => {
    const item = itemAt(0)
    render(<UpdateCartItem lineId={item.id} />)
    const qtyInput = screen.getByLabelText(/^quantity$/i) as HTMLInputElement
    expect(qtyInput.value).toBe(String(item.quantity))
  })

  it('increments quantity on + click', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(<UpdateCartItem lineId={item.id} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(currentQuantity()).toBe(item.quantity + 1)
  })

  it('decrements quantity on - click', async () => {
    const item = itemAt(3)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(<UpdateCartItem lineId={item.id} />)
    await user.click(screen.getByRole('button', { name: /decrease quantity/i }))
    expect(currentQuantity()).toBe(item.quantity - 1)
  })

  it('clamps to minQuantity', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [{ ...item, quantity: 1 }], hydrated: false })
    })
    const user = userEvent.setup()
    render(<UpdateCartItem lineId={item.id} minQuantity={1} />)
    await user.click(screen.getByRole('button', { name: /decrease quantity/i }))
    expect(currentQuantity()).toBe(1)
  })

  it('clamps to maxQuantity', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [{ ...item, quantity: 5 }], hydrated: false })
    })
    const user = userEvent.setup()
    render(<UpdateCartItem lineId={item.id} maxQuantity={5} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(currentQuantity()).toBe(5)
  })

  it('removes item when quantity goes to 0', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [{ ...item, quantity: 1 }], hydrated: false })
    })
    const user = userEvent.setup()
    render(<UpdateCartItem lineId={item.id} minQuantity={0} />)
    await user.click(screen.getByRole('button', { name: /decrease quantity/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('type into input updates quantity', () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    render(<UpdateCartItem lineId={item.id} />)
    const input = screen.getByLabelText(/^quantity$/i) as HTMLInputElement
    fireEvent.change(input, { target: { value: '7' } })
    expect(currentQuantity()).toBe(7)
  })

  it('renders variant picker when provided', () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    render(
      <UpdateCartItem
        lineId={item.id}
        showVariantPicker={true}
        availableVariants={item.additionalVariants}
      />,
    )
    expect(screen.getByLabelText(/size/i)).toBeInTheDocument()
  })

  it('does not render variant picker when not shown', () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    render(<UpdateCartItem lineId={item.id} showVariantPicker={false} />)
    expect(screen.queryByLabelText(/size/i)).not.toBeInTheDocument()
  })

  it('selecting a new variant shows pending state and confirm', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <UpdateCartItem
        lineId={item.id}
        showVariantPicker={true}
        availableVariants={item.additionalVariants}
      />,
    )
    await user.selectOptions(screen.getByLabelText(/size/i), 'v-aura-sweater-charcoal-l')
    expect(screen.getByText(/pending variant change/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirm variant change/i })).toBeInTheDocument()
  })

  it('confirm variant change updates the cart', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <UpdateCartItem
        lineId={item.id}
        showVariantPicker={true}
        availableVariants={item.additionalVariants}
      />,
    )
    await user.selectOptions(screen.getByLabelText(/size/i), 'v-aura-sweater-charcoal-l')
    await user.click(screen.getByRole('button', { name: /confirm variant change/i }))
    expect(currentVariantId()).toBe('v-aura-sweater-charcoal-l')
  })

  it('cancel variant change reverts the pending selection', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <UpdateCartItem
        lineId={item.id}
        showVariantPicker={true}
        availableVariants={item.additionalVariants}
      />,
    )
    await user.selectOptions(screen.getByLabelText(/size/i), 'v-aura-sweater-charcoal-l')
    await user.click(screen.getByRole('button', { name: /cancel variant change/i }))
    expect(currentVariantId()).toBe(item.variantId)
  })

  it('fires onQuantityChange callback', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    let captured = 0
    render(
      <UpdateCartItem
        lineId={item.id}
        onQuantityChange={(_id, q) => {
          captured = q
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(captured).toBe(item.quantity + 1)
  })

  it('hides quantity stepper when showQuantityStepper=false', () => {
    const item = itemAt(0)
    render(<UpdateCartItem lineId={item.id} showQuantityStepper={false} />)
    expect(screen.queryByRole('button', { name: /increase quantity/i })).not.toBeInTheDocument()
  })

  it('readOnly disables buttons', () => {
    const item = itemAt(0)
    const { container } = render(<UpdateCartItem lineId={item.id} readOnly />)
    const inc = within(container as HTMLElement).getByRole('button', { name: /increase quantity/i })
    expect(inc).toBeDisabled()
  })
})
