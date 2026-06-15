import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  RemoveFromWishlistButton,
  BulkRemoveFromWishlist,
} from './remove-from-wishlist-button'
import { useWishlistStore } from './wishlist-store'
import { sampleWishlistItemInputs } from './sample-data'

const AURA = sampleWishlistItemInputs[0]!
const TUNDRA = sampleWishlistItemInputs[1]!
const GLACIER = sampleWishlistItemInputs[2]!

describe('RemoveFromWishlistButton', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
      useWishlistStore.getState().add(AURA)
    })
  })

  it('removes from wishlist on click', async () => {
    const user = userEvent.setup()
    render(<RemoveFromWishlistButton productId="aura-sweater" />)
    await user.click(screen.getByRole('button'))
    expect(useWishlistStore.getState().items.length).toBe(0)
  })

  it('calls onRemove callback', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<RemoveFromWishlistButton productId="aura-sweater" onRemove={onRemove} />)
    await user.click(screen.getByRole('button'))
    expect(onRemove).toHaveBeenCalledWith('aura-sweater')
  })

  it('opens confirm modal when confirm=true', async () => {
    const user = userEvent.setup()
    render(<RemoveFromWishlistButton productId="aura-sweater" confirm />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByText(/remove from wishlist\?/i)).toBeInTheDocument()
    expect(useWishlistStore.getState().items.length).toBe(1)
  })

  it('does not remove when cancelled', async () => {
    const user = userEvent.setup()
    render(<RemoveFromWishlistButton productId="aura-sweater" confirm confirmTitle="Sure?" />)
    await user.click(screen.getByRole('button'))
    await user.click(screen.getByRole('button', { name: /keep/i }))
    expect(useWishlistStore.getState().items.length).toBe(1)
  })

  it('removes when confirmed in modal', async () => {
    const user = userEvent.setup()
    render(<RemoveFromWishlistButton productId="aura-sweater" confirm confirmTitle="Sure?" />)
    await user.click(screen.getByRole('button'))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /^remove$/i }))
    expect(useWishlistStore.getState().items.length).toBe(0)
  })

  it('renders different variants', () => {
    const { rerender } = render(<RemoveFromWishlistButton productId="x" variant="icon" />)
    expect(screen.getByRole('button').className).toMatch(/h-9/)
    rerender(
      <RemoveFromWishlistButton productId="x" variant="text" removeLabel="Remove" />,
    )
    expect(screen.getByText(/remove/i)).toBeInTheDocument()
  })

  it('hides icon when showIcon is false', () => {
    render(<RemoveFromWishlistButton productId="x" variant="text" showIcon={false} />)
    expect(screen.queryByRole('img', { hidden: true })).toBeNull()
  })

  it('uses productName in aria-label', () => {
    render(<RemoveFromWishlistButton productId="x" productName="Aura Sweater" />)
    expect(screen.getByRole('button', { name: /remove aura sweater/i })).toBeInTheDocument()
  })

  it('stopPropagation prevents parent onClick', async () => {
    const user = userEvent.setup()
    const parentClick = vi.fn()
    render(
      <div onClick={parentClick}>
        <RemoveFromWishlistButton productId="aura-sweater" />
      </div>,
    )
    await user.click(screen.getByRole('button'))
    expect(parentClick).not.toHaveBeenCalled()
  })
})

import { within } from '@testing-library/react'

describe('BulkRemoveFromWishlist', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().add(TUNDRA)
      useWishlistStore.getState().add(GLACIER)
    })
  })

  it('renders with count', () => {
    render(<BulkRemoveFromWishlist productIds={['aura-sweater', 'tundra-coat']} />)
    expect(screen.getByText(/\(2\)/)).toBeInTheDocument()
  })

  it('is disabled when no items selected', () => {
    render(<BulkRemoveFromWishlist productIds={[]} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('opens confirm modal on click', async () => {
    const user = userEvent.setup()
    render(<BulkRemoveFromWishlist productIds={['aura-sweater', 'tundra-coat']} />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByText(/remove 2 items/i)).toBeInTheDocument()
    expect(useWishlistStore.getState().items.length).toBe(3)
  })

  it('removes all when confirmed', async () => {
    const user = userEvent.setup()
    render(<BulkRemoveFromWishlist productIds={['aura-sweater', 'tundra-coat']} />)
    await user.click(screen.getByRole('button'))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /^remove$/i }))
    expect(useWishlistStore.getState().items.length).toBe(1)
    expect(useWishlistStore.getState().items[0]!.productId).toBe('glacier-tee')
  })

  it('calls onRemove callback with removed ids', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(
      <BulkRemoveFromWishlist
        productIds={['aura-sweater', 'tundra-coat']}
        onRemove={onRemove}
      />,
    )
    await user.click(screen.getByRole('button'))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /^remove$/i }))
    expect(onRemove).toHaveBeenCalledWith(['aura-sweater', 'tundra-coat'])
  })
})
