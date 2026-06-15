import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistHeader } from './wishlist-header'

describe('WishlistHeader', () => {
  it('renders the title and count', () => {
    render(<WishlistHeader count={3} />)
    expect(screen.getByRole('heading', { level: 1, name: /wishlist/i })).toBeInTheDocument()
    expect(screen.getByText(/3 items/i)).toBeInTheDocument()
  })

  it('uses singular "item" for 1', () => {
    render(<WishlistHeader count={1} />)
    expect(screen.getByText(/1 item\b/i)).toBeInTheDocument()
  })

  it('renders custom title', () => {
    render(<WishlistHeader count={2} title="Saved Pieces" />)
    expect(screen.getByRole('heading', { level: 1, name: /saved pieces/i })).toBeInTheDocument()
  })

  it('renders subtitle when provided', () => {
    render(<WishlistHeader count={2} subtitle="from this season" />)
    expect(screen.getByText(/from this season/i)).toBeInTheDocument()
  })

  it('shows share button when shareUrl provided', async () => {
    const user = userEvent.setup()
    render(<WishlistHeader count={2} shareUrl="https://example.com/wl" />)
    await user.click(screen.getByRole('button', { name: /share wishlist/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('hides share button when shareUrl absent', () => {
    render(<WishlistHeader count={2} />)
    expect(screen.queryByRole('button', { name: /share wishlist/i })).not.toBeInTheDocument()
  })

  it('shows clear all button when count > 0', () => {
    render(<WishlistHeader count={3} onClearAll={() => {}} />)
    expect(screen.getByRole('button', { name: /clear all/i })).toBeInTheDocument()
  })

  it('hides clear all button when count is 0', () => {
    render(<WishlistHeader count={0} onClearAll={() => {}} />)
    expect(screen.queryByRole('button', { name: /clear all/i })).not.toBeInTheDocument()
  })

  it('hides clear all when showClearAll=false', () => {
    render(<WishlistHeader count={3} showClearAll={false} onClearAll={() => {}} />)
    expect(screen.queryByRole('button', { name: /clear all/i })).not.toBeInTheDocument()
  })

  it('opens confirm modal on clear all click', async () => {
    const user = userEvent.setup()
    render(<WishlistHeader count={2} onClearAll={() => {}} />)
    await user.click(screen.getByRole('button', { name: /clear all/i }))
    expect(screen.getByText(/clear your wishlist\?/i)).toBeInTheDocument()
  })

  it('calls onClearAll when confirmed', async () => {
    const user = userEvent.setup()
    const onClearAll = vi.fn()
    render(<WishlistHeader count={2} onClearAll={onClearAll} />)
    await user.click(screen.getByRole('button', { name: /clear all/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /clear wishlist/i }))
    expect(onClearAll).toHaveBeenCalled()
  })

  it('does not call onClearAll when cancelled', async () => {
    const user = userEvent.setup()
    const onClearAll = vi.fn()
    render(<WishlistHeader count={2} onClearAll={onClearAll} />)
    await user.click(screen.getByRole('button', { name: /clear all/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /keep items/i }))
    expect(onClearAll).not.toHaveBeenCalled()
  })
})
