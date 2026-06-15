import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistList } from './wishlist-list'
import { sampleWishlistItems } from './sample-data'

const items = sampleWishlistItems

describe('WishlistList', () => {
  it('renders all items', () => {
    render(<WishlistList items={items} />)
    expect(screen.getByText(/aura sweater/i)).toBeInTheDocument()
    expect(screen.getByText(/tundra coat/i)).toBeInTheDocument()
    expect(screen.getByText(/glacier tee/i)).toBeInTheDocument()
  })

  it('renders empty state when no items', () => {
    render(<WishlistList items={[]} emptyMessage="Nothing saved yet" />)
    expect(screen.getByText(/nothing saved yet/i)).toBeInTheDocument()
  })

  it('uses default empty message', () => {
    render(<WishlistList items={[]} />)
    expect(screen.getByText(/wishlist is empty/i)).toBeInTheDocument()
  })

  it('renders selection checkboxes when selectable', () => {
    render(<WishlistList items={items} selectable />)
    const checkboxes = screen.getAllByRole('checkbox', { name: /select/i })
    expect(checkboxes.length).toBeGreaterThan(0)
  })

  it('fires onSelectionChange when item selected', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<WishlistList items={items} selectable onSelectionChange={onSelectionChange} />)
    const checkbox = screen.getAllByRole('checkbox', { name: /select/i })[0]!
    await user.click(checkbox)
    expect(onSelectionChange).toHaveBeenCalled()
  })

  it('respects defaultSelectedIds', () => {
    render(<WishlistList items={items} selectable defaultSelectedIds={['aura-sweater']} />)
    const first = screen.getByRole('checkbox', { name: /select aura sweater/i })
    expect(first).toBeChecked()
  })

  it('respects controlled selectedIds', () => {
    render(<WishlistList items={items} selectable selectedIds={['tundra-coat']} />)
    expect(screen.getByRole('checkbox', { name: /select tundra coat/i })).toBeChecked()
  })

  it('renders search input when enableSearch', () => {
    render(<WishlistList items={items} enableSearch />)
    expect(screen.getByRole('searchbox', { name: /search wishlist/i })).toBeInTheDocument()
  })

  it('filters items by search query', async () => {
    const user = userEvent.setup()
    render(<WishlistList items={items} enableSearch />)
    const search = screen.getByRole('searchbox')
    await user.type(search, 'tundra')
    expect(screen.getByText(/tundra coat/i)).toBeInTheDocument()
    expect(screen.queryByText(/aura sweater/i)).not.toBeInTheDocument()
  })

  it('shows no-match message when search yields nothing', async () => {
    const user = userEvent.setup()
    render(<WishlistList items={items} enableSearch />)
    await user.type(screen.getByRole('searchbox'), 'qqqqq')
    expect(screen.getByText(/no items match/i)).toBeInTheDocument()
  })

  it('calls onAddToBag when Add to bag clicked', async () => {
    const user = userEvent.setup()
    const onAddToBag = vi.fn()
    render(<WishlistList items={items} onAddToBag={onAddToBag} />)
    const addBtns = screen.getAllByRole('button', { name: /add to bag/i })
    await user.click(addBtns[0]!)
    expect(onAddToBag).toHaveBeenCalled()
  })

  it('applies grid layout', () => {
    const { container } = render(<WishlistList items={items} layout="grid" />)
    const list = container.querySelector('ul[role="list"]')
    expect(list?.className).toMatch(/sm:grid/)
  })

  it('renders remove buttons by default', () => {
    render(<WishlistList items={items} />)
    expect(screen.getAllByRole('button', { name: /remove/i }).length).toBe(items.length)
  })

  it('hides remove when showRemove=false', () => {
    render(<WishlistList items={items} showRemove={false} />)
    expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument()
  })

  it('marks items as adding when addingToBagIds matches', () => {
    render(<WishlistList items={items} onAddToBag={() => {}} addingToBagIds={['aura-sweater']} />)
    const article = screen.getByRole('article', { name: /aura sweater/i })
    expect(within(article).getByText(/adding…/i)).toBeInTheDocument()
  })
})
