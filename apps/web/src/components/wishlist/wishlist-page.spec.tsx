import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistPage } from './wishlist-page'
import { useWishlistStore } from './wishlist-store'
import { sampleWishlistItems } from './sample-data'

const items = sampleWishlistItems

describe('WishlistPage', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
    })
  })

  it('renders empty state when no items', () => {
    render(<WishlistPage initialItems={[]} />)
    expect(screen.getByRole('heading', { name: /wishlist is empty/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /start shopping/i })).toBeInTheDocument()
  })

  it('renders the header with count', () => {
    render(<WishlistPage initialItems={items} />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`${items.length} items`))).toBeInTheDocument()
  })

  it('renders all items', () => {
    render(<WishlistPage initialItems={items} />)
    items.forEach(i => {
      expect(screen.getByRole('heading', { name: new RegExp(i.name, 'i') })).toBeInTheDocument()
    })
  })

  it('renders share button when shareUrl provided', async () => {
    const user = userEvent.setup()
    render(<WishlistPage initialItems={items} shareUrl="https://example.com/wl" />)
    await user.click(screen.getByRole('button', { name: /share wishlist/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows sort and filter selects by default', () => {
    render(<WishlistPage initialItems={items} />)
    expect(screen.getByRole('combobox', { name: /filter wishlist/i })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /sort wishlist/i })).toBeInTheDocument()
  })

  it('hides sort and filter when disabled', () => {
    render(<WishlistPage initialItems={items} enableSort={false} enableFilter={false} />)
    expect(screen.queryByRole('combobox', { name: /filter wishlist/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: /sort wishlist/i })).not.toBeInTheDocument()
  })

  it('hides selection when selectable=false', () => {
    render(<WishlistPage initialItems={items} selectable={false} />)
    expect(screen.queryByRole('checkbox', { name: /select all/i })).not.toBeInTheDocument()
  })

  it('selecting all and clicking remove', async () => {
    const user = userEvent.setup()
    const onBulkRemove = vi.fn()
    render(<WishlistPage initialItems={items} onBulkRemove={onBulkRemove} />)
    await user.click(screen.getByRole('checkbox', { name: /select all/i }))
    const removeBtns = screen.getAllByRole('button', { name: /remove/i })
    const toolbarRemove = removeBtns.find(b => b.closest('[role="region"]'))!
    await user.click(toolbarRemove)
    expect(onBulkRemove).toHaveBeenCalled()
    expect(screen.queryByRole('checkbox', { name: /select all/i })).toBeInTheDocument()
  })

  it('calls onAddToBag when add to bag clicked', async () => {
    const user = userEvent.setup()
    const onAddToBag = vi.fn()
    render(<WishlistPage initialItems={items} onAddToBag={onAddToBag} />)
    const addBtns = screen.getAllByRole('button', { name: /add to bag/i })
    await user.click(addBtns[0]!)
    expect(onAddToBag).toHaveBeenCalled()
  })

  it('calls onMoveToBag when present', async () => {
    const user = userEvent.setup()
    const onMoveToBag = vi.fn()
    render(<WishlistPage initialItems={items} showMoveToBag onMoveToBag={onMoveToBag} />)
    const moveBtns = screen.getAllByRole('button', { name: /move to bag/i })
    await user.click(moveBtns[0]!)
    expect(onMoveToBag).toHaveBeenCalled()
  })

  it('renders "Add all to bag" when onAddAllToBag provided', async () => {
    const user = userEvent.setup()
    const onAddAllToBag = vi.fn()
    render(<WishlistPage initialItems={items} onAddAllToBag={onAddAllToBag} />)
    await user.click(screen.getByRole('button', { name: /add all to bag/i }))
    expect(onAddAllToBag).toHaveBeenCalled()
  })

  it('clears all when confirmed', async () => {
    const user = userEvent.setup()
    const onClearAll = vi.fn()
    render(<WishlistPage initialItems={items} onClearAll={onClearAll} />)
    await user.click(screen.getByRole('button', { name: /clear all/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /clear wishlist/i }))
    expect(onClearAll).toHaveBeenCalled()
  })

  it('filters by stock when in-stock selected', async () => {
    const user = userEvent.setup()
    render(<WishlistPage initialItems={items} />)
    const filter = screen.getByRole('combobox', { name: /filter wishlist/i })
    await user.selectOptions(filter, 'in_stock')
    const outOfStockItems = items.filter(i => !i.inStock)
    outOfStockItems.forEach(i => {
      expect(screen.queryByRole('heading', { name: new RegExp(i.name, 'i') })).not.toBeInTheDocument()
    })
  })

  it('sorts by name when selected', async () => {
    const user = userEvent.setup()
    render(<WishlistPage initialItems={items} />)
    const combos = screen.getAllByRole('combobox')
    const sort = combos.find(c => c.textContent?.toLowerCase().includes('sort'))!
    await user.selectOptions(sort, 'name')
    const headings = screen.getAllByRole('heading', { level: 3 })
    const names = headings.map(h => h.textContent)
    const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name))
    sorted.forEach((item, idx) => {
      expect(names[idx]).toMatch(new RegExp(item.name, 'i'))
    })
  })

  it('renders search input by default', () => {
    render(<WishlistPage initialItems={items} />)
    expect(screen.getByRole('searchbox', { name: /search wishlist/i })).toBeInTheDocument()
  })
})

import { act } from '@testing-library/react'
