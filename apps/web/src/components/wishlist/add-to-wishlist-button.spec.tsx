import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddToWishlistButton } from './add-to-wishlist-button'
import { useWishlistStore } from './wishlist-store'
import { sampleWishlistItemInputs } from './sample-data'

const AURA = sampleWishlistItemInputs[0]!
const TUNDRA = sampleWishlistItemInputs[1]!

describe('AddToWishlistButton', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
    })
  })

  it('renders with add label by default', () => {
    render(<AddToWishlistButton product={AURA} showLabel />)
    expect(screen.getByRole('button', { name: /add aura sweater to wishlist/i })).toBeInTheDocument()
  })

  it('adds to wishlist on click', async () => {
    const user = userEvent.setup()
    render(<AddToWishlistButton product={AURA} />)
    await user.click(screen.getByRole('button'))
    expect(useWishlistStore.getState().items.length).toBe(1)
    expect(useWishlistStore.getState().items[0]!.productId).toBe('aura-sweater')
  })

  it('removes from wishlist on second click', async () => {
    const user = userEvent.setup()
    render(<AddToWishlistButton product={AURA} />)
    const btn = screen.getByRole('button')
    await user.click(btn)
    expect(useWishlistStore.getState().items.length).toBe(1)
    await user.click(btn)
    expect(useWishlistStore.getState().items.length).toBe(0)
  })

  it('reflects wishlist state with aria-pressed', async () => {
    const user = userEvent.setup()
    render(<AddToWishlistButton product={AURA} />)
    const btn = screen.getByRole('button')
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    await user.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls onAdd and onToggle when adding', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onRemove = vi.fn()
    const onToggle = vi.fn()
    render(
      <AddToWishlistButton product={AURA} onAdd={onAdd} onRemove={onRemove} onToggle={onToggle} />,
    )
    await user.click(screen.getByRole('button'))
    expect(onAdd).toHaveBeenCalledWith('aura-sweater')
    expect(onRemove).not.toHaveBeenCalled()
    expect(onToggle).toHaveBeenCalledWith('aura-sweater', true)
  })

  it('calls onRemove and onToggle when removing', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onRemove = vi.fn()
    const onToggle = vi.fn()
    render(
      <AddToWishlistButton product={AURA} onAdd={onAdd} onRemove={onRemove} onToggle={onToggle} />,
    )
    const btn = screen.getByRole('button')
    await user.click(btn)
    await user.click(btn)
    expect(onRemove).toHaveBeenCalledWith('aura-sweater')
    expect(onToggle).toHaveBeenLastCalledWith('aura-sweater', false)
  })

  it('respects controlled inWishlist prop', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<AddToWishlistButton product={AURA} inWishlist onToggle={onToggle} />)
    const btn = screen.getByRole('button')
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    await user.click(btn)
    expect(onToggle).toHaveBeenCalledWith('aura-sweater', false)
  })

  it('does not toggle state when controlled', async () => {
    const user = userEvent.setup()
    render(<AddToWishlistButton product={AURA} inWishlist={false} />)
    const btn = screen.getByRole('button')
    await user.click(btn)
    expect(useWishlistStore.getState().items.length).toBe(0)
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders different variants', () => {
    const { rerender } = render(<AddToWishlistButton product={AURA} variant="icon" />)
    expect(screen.getByRole('button').className).toMatch(/h-10/)
    rerender(<AddToWishlistButton product={AURA} variant="icon-sm" />)
    expect(screen.getByRole('button').className).toMatch(/h-8/)
    rerender(<AddToWishlistButton product={AURA} variant="icon-lg" />)
    expect(screen.getByRole('button').className).toMatch(/h-12/)
    rerender(<AddToWishlistButton product={AURA} variant="full" showLabel />)
    expect(screen.getByRole('button', { name: /add/i })).toBeInTheDocument()
  })

  it('shows saved state for full variant when in wishlist', () => {
    render(<AddToWishlistButton product={AURA} variant="full" showLabel inWishlist />)
    expect(screen.getByText(/saved/i)).toBeInTheDocument()
  })

  it('is disabled when disabled prop is set', () => {
    render(<AddToWishlistButton product={AURA} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('stopPropagation prevents parent onClick', async () => {
    const user = userEvent.setup()
    const parentClick = vi.fn()
    render(
      <button type="button" onClick={parentClick}>
        <AddToWishlistButton product={AURA} />
      </button>,
    )
    await user.click(screen.getByRole('button', { name: /add/i }))
    expect(parentClick).not.toHaveBeenCalled()
  })

  it('updates when other product added to wishlist store', () => {
    render(<AddToWishlistButton product={TUNDRA} />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
    act(() => {
      useWishlistStore.getState().add(TUNDRA)
    })
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
  })
})
