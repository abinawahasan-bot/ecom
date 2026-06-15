import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistToolbar } from './wishlist-toolbar'

describe('WishlistToolbar', () => {
  it('renders nothing actionable when no handlers', () => {
    render(<WishlistToolbar totalCount={3} selectedCount={0} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('renders select all checkbox when onSelectAll provided', () => {
    render(<WishlistToolbar totalCount={3} selectedCount={0} onSelectAll={() => {}} />)
    expect(screen.getByRole('checkbox', { name: /select all/i })).toBeInTheDocument()
  })

  it('fires onSelectAll with true when checkbox clicked', async () => {
    const user = userEvent.setup()
    const onSelectAll = vi.fn()
    render(<WishlistToolbar totalCount={3} selectedCount={0} onSelectAll={onSelectAll} />)
    await user.click(screen.getByRole('checkbox'))
    expect(onSelectAll).toHaveBeenCalledWith(true)
  })

  it('shows selection actions when selectedCount > 0', () => {
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onAddSelectedToBag={() => {}}
        onMoveSelectedToBag={() => {}}
        onRemoveSelected={() => {}}
      />,
    )
    expect(screen.getByText(/2 selected/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add to bag/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /move to bag/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument()
  })

  it('hides actions based on show* flags', () => {
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onAddSelectedToBag={() => {}}
        onMoveSelectedToBag={() => {}}
        onRemoveSelected={() => {}}
        showAddSelectedToBag={false}
        showMoveSelectedToBag={false}
        showRemoveSelected={false}
      />,
    )
    expect(screen.queryByRole('button', { name: /add to bag/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /move to bag/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument()
  })

  it('fires onAddSelectedToBag when clicked', async () => {
    const user = userEvent.setup()
    const onAddSelectedToBag = vi.fn()
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onAddSelectedToBag={onAddSelectedToBag}
      />,
    )
    await user.click(screen.getByRole('button', { name: /add to bag/i }))
    expect(onAddSelectedToBag).toHaveBeenCalled()
  })

  it('fires onRemoveSelected when clicked', async () => {
    const user = userEvent.setup()
    const onRemoveSelected = vi.fn()
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onRemoveSelected={onRemoveSelected}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove/i }))
    expect(onRemoveSelected).toHaveBeenCalled()
  })

  it('fires onMoveSelectedToBag when clicked', async () => {
    const user = userEvent.setup()
    const onMoveSelectedToBag = vi.fn()
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onMoveSelectedToBag={onMoveSelectedToBag}
      />,
    )
    await user.click(screen.getByRole('button', { name: /move to bag/i }))
    expect(onMoveSelectedToBag).toHaveBeenCalled()
  })

  it('fires onClearSelection when X clicked', async () => {
    const user = userEvent.setup()
    const onClearSelection = vi.fn()
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={2}
        onSelectAll={() => {}}
        onClearSelection={onClearSelection}
      />,
    )
    await user.click(screen.getByRole('button', { name: /clear selection/i }))
    expect(onClearSelection).toHaveBeenCalled()
  })

  it('renders filter and sort slots', () => {
    render(
      <WishlistToolbar
        totalCount={3}
        selectedCount={0}
        filter={<div>filter-marker</div>}
        sort={<div>sort-marker</div>}
      />,
    )
    expect(screen.getByText('filter-marker')).toBeInTheDocument()
    expect(screen.getByText('sort-marker')).toBeInTheDocument()
  })
})
