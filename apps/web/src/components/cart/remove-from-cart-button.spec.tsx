import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  BulkRemoveFromCartButton,
  RemoveFromCartButton,
} from './remove-from-cart-button'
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

describe('RemoveFromCartButton', () => {
  beforeEach(() => {
    resetStore()
  })

  it('removes item from cart on click (text variant)', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        variant="text"
        showIcon={false}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('icon variant renders icon button', () => {
    const item = itemAt(0)
    render(<RemoveFromCartButton lineId={item.id} productName={item.name} variant="icon" />)
    expect(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i })).toBeInTheDocument()
  })

  it('compact variant renders compact button with label', () => {
    const item = itemAt(0)
    render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        variant="compact"
        removeLabel="Delete"
      />,
    )
    expect(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i })).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  it('inline variant renders underlined text', () => {
    const item = itemAt(0)
    render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        variant="inline"
        removeLabel="Delete"
      />,
    )
    expect(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i })).toBeInTheDocument()
    expect(screen.getByText('Delete')).toBeInTheDocument()
  })

  it('confirm=true opens confirm modal', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        confirm
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/remove from bag/i)).toBeInTheDocument()
  })

  it('confirming in modal removes from cart', async () => {
    const item = itemAt(0)
    act(() => {
      useCartStore.setState({ items: [item], hydrated: false })
    })
    const user = userEvent.setup()
    render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        confirm
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    await user.click(screen.getByRole('button', { name: /^remove$/i }))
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
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        onRemove={id => {
          captured = id
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove aura cashmere sweater from bag/i }))
    expect(captured).toBe(item.id)
  })

  it('showIcon=false hides icon', () => {
    const item = itemAt(0)
    const { container } = render(
      <RemoveFromCartButton
        lineId={item.id}
        productName={item.name}
        variant="text"
        showIcon={false}
        removeLabel="Delete"
      />,
    )
    expect(container.querySelector('svg')).toBeNull()
  })
})

describe('BulkRemoveFromCartButton', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders nothing when count is 0', () => {
    const { container } = render(<BulkRemoveFromCartButton lineIds={[]} count={0} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders the button with count badge', () => {
    render(<BulkRemoveFromCartButton lineIds={['a', 'b']} count={2} confirm={false} />)
    expect(screen.getByRole('button', { name: /remove 2 selected/i })).toBeInTheDocument()
    expect(screen.getByText('Remove 2')).toBeInTheDocument()
  })

  it('singular label for count of 1', () => {
    render(<BulkRemoveFromCartButton lineIds={['a']} count={1} confirm={false} />)
    expect(screen.getByText('Remove 1')).toBeInTheDocument()
  })

  it('confirm=true opens confirm modal', async () => {
    const user = userEvent.setup()
    render(<BulkRemoveFromCartButton lineIds={['a', 'b']} count={2} confirm />)
    await user.click(screen.getByRole('button', { name: /remove 2 selected/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('confirming in modal removes from cart', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0), itemAt(1)], hydrated: false })
    })
    const user = userEvent.setup()
    const ids = useCartStore.getState().items.map(i => i.id)
    render(<BulkRemoveFromCartButton lineIds={ids} count={ids.length} confirm />)
    await user.click(screen.getByRole('button', { name: /remove 2 selected/i }))
    await user.click(screen.getByRole('button', { name: /^remove$/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('clicking without confirm removes immediately', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0), itemAt(1)], hydrated: false })
    })
    const user = userEvent.setup()
    const ids = useCartStore.getState().items.map(i => i.id)
    render(<BulkRemoveFromCartButton lineIds={ids} count={ids.length} confirm={false} />)
    await user.click(screen.getByRole('button', { name: /remove 2 selected/i }))
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('fires onRemove callback', async () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0), itemAt(1)], hydrated: false })
    })
    const user = userEvent.setup()
    const ids = useCartStore.getState().items.map(i => i.id)
    let captured: string[] = []
    render(
      <BulkRemoveFromCartButton
        lineIds={ids}
        count={ids.length}
        confirm={false}
        onRemove={xs => {
          captured = xs
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove 2 selected/i }))
    expect(captured).toEqual(ids)
  })
})
