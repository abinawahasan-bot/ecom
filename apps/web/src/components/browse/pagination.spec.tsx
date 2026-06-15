import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  buildPaginationInfo,
  Pagination,
  PaginationInfoView,
  PageSizeSelector,
  LoadMore,
  JumpToPage,
  PaginationControl,
} from './pagination'

describe('buildPaginationInfo', () => {
  it('handles empty list', () => {
    const info = buildPaginationInfo(1, 24, 0)
    expect(info.totalItems).toBe(0)
    expect(info.startIndex).toBe(0)
    expect(info.endIndex).toBe(0)
    expect(info.hasNext).toBe(false)
    expect(info.hasPrevious).toBe(false)
    expect(info.totalPages).toBe(1)
  })

  it('calculates start and end indices on first page', () => {
    const info = buildPaginationInfo(1, 24, 100)
    expect(info.startIndex).toBe(1)
    expect(info.endIndex).toBe(24)
    expect(info.hasNext).toBe(true)
    expect(info.hasPrevious).toBe(false)
    expect(info.totalPages).toBe(5)
  })

  it('calculates start and end indices on middle page', () => {
    const info = buildPaginationInfo(3, 24, 100)
    expect(info.startIndex).toBe(49)
    expect(info.endIndex).toBe(72)
    expect(info.hasNext).toBe(true)
    expect(info.hasPrevious).toBe(true)
  })

  it('clamps page to last page', () => {
    const info = buildPaginationInfo(99, 24, 100)
    expect(info.page).toBe(5)
    expect(info.endIndex).toBe(100)
    expect(info.hasNext).toBe(false)
    expect(info.hasPrevious).toBe(true)
  })

  it('clamps page to first when less than 1', () => {
    const info = buildPaginationInfo(0, 24, 100)
    expect(info.page).toBe(1)
  })

  it('handles exact multiple of page size', () => {
    const info = buildPaginationInfo(1, 10, 100)
    expect(info.totalPages).toBe(10)
  })
})

describe('Pagination', () => {
  it('renders pagination nav', () => {
    const info = buildPaginationInfo(1, 24, 100)
    render(<Pagination info={info} />)
    expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument()
  })

  it('renders all page numbers for small total', () => {
    const info = buildPaginationInfo(1, 10, 50)
    render(<Pagination info={info} />)
    const nav = screen.getByRole('navigation')
    for (let i = 1; i <= 5; i++) {
      expect(within(nav).getByRole('button', { name: `Go to page ${i}` })).toBeInTheDocument()
    }
  })

  it('marks current page with aria-current', () => {
    const info = buildPaginationInfo(3, 10, 100)
    render(<Pagination info={info} />)
    const current = screen.getByRole('button', { name: 'Go to page 3' })
    expect(current).toHaveAttribute('aria-current', 'page')
  })

  it('fires onPageChange when page clicked', async () => {
    const onPageChange = vi.fn()
    const user = userEvent.setup()
    const info = buildPaginationInfo(1, 10, 50)
    render(<Pagination info={info} onPageChange={onPageChange} />)
    const btn = screen.getByRole('button', { name: 'Go to page 2' })
    await user.click(btn)
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('disables prev on first page', () => {
    const info = buildPaginationInfo(1, 10, 50)
    render(<Pagination info={info} />)
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled()
  })

  it('disables next on last page', () => {
    const info = buildPaginationInfo(5, 10, 50)
    render(<Pagination info={info} />)
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled()
  })

  it('renders ellipsis for large page count', () => {
    const info = buildPaginationInfo(5, 10, 500)
    render(<Pagination info={info} />)
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
  })

  it('does not render first/last buttons when showFirstLast is false', () => {
    const info = buildPaginationInfo(3, 10, 100)
    render(<Pagination info={info} showFirstLast={false} />)
    expect(screen.queryByRole('button', { name: /first page/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /last page/i })).not.toBeInTheDocument()
  })

  it('first button navigates to page 1', async () => {
    const onPageChange = vi.fn()
    const user = userEvent.setup()
    const info = buildPaginationInfo(5, 10, 100)
    render(<Pagination info={info} onPageChange={onPageChange} />)
    const btn = screen.getByRole('button', { name: /first page/i })
    await user.click(btn)
    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('last button navigates to last page', async () => {
    const onPageChange = vi.fn()
    const user = userEvent.setup()
    const info = buildPaginationInfo(1, 10, 100)
    render(<Pagination info={info} onPageChange={onPageChange} />)
    const btn = screen.getByRole('button', { name: /last page/i })
    await user.click(btn)
    expect(onPageChange).toHaveBeenCalledWith(10)
  })

  it('does not call onPageChange when clicking current page', async () => {
    const onPageChange = vi.fn()
    const user = userEvent.setup()
    const info = buildPaginationInfo(3, 10, 100)
    render(<Pagination info={info} onPageChange={onPageChange} />)
    const btn = screen.getByRole('button', { name: 'Go to page 3' })
    await user.click(btn)
    expect(onPageChange).not.toHaveBeenCalled()
  })
})

describe('PaginationInfoView', () => {
  it('shows range and total', () => {
    const info = buildPaginationInfo(2, 24, 100)
    render(<PaginationInfoView info={info} />)
    expect(screen.getByText(/Showing/i)).toBeInTheDocument()
    expect(screen.getByText('25')).toBeInTheDocument()
    expect(screen.getByText('48')).toBeInTheDocument()
    expect(screen.getByText('100')).toBeInTheDocument()
  })

  it('shows empty label when no items', () => {
    const info = buildPaginationInfo(1, 24, 0)
    render(<PaginationInfoView info={info} />)
    expect(screen.getByText(/no results/i)).toBeInTheDocument()
  })
})

describe('PageSizeSelector', () => {
  it('renders select with default options', () => {
    render(<PageSizeSelector pageSize={24} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.options).toHaveLength(4)
    expect(select.value).toBe('24')
  })

  it('uses custom options', () => {
    render(<PageSizeSelector pageSize={10} options={[10, 20, 50]} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.options).toHaveLength(3)
  })

  it('fires onChange when page size changes', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PageSizeSelector pageSize={24} onChange={onChange} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    await user.selectOptions(select, '48')
    expect(onChange).toHaveBeenCalledWith(48)
  })
})

describe('LoadMore', () => {
  it('renders Load more button when has next', () => {
    const info = buildPaginationInfo(1, 24, 100)
    render(<LoadMore info={info} />)
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument()
  })

  it('renders no more text when on last page', () => {
    const info = buildPaginationInfo(5, 24, 100)
    render(<LoadMore info={info} />)
    expect(screen.queryByRole('button', { name: /load more/i })).not.toBeInTheDocument()
    expect(screen.getByText(/no more/i)).toBeInTheDocument()
  })

  it('fires onLoadMore when clicked', async () => {
    const onLoadMore = vi.fn()
    const user = userEvent.setup()
    const info = buildPaginationInfo(1, 24, 100)
    render(<LoadMore info={info} onLoadMore={onLoadMore} />)
    const btn = screen.getByRole('button', { name: /load more/i })
    await user.click(btn)
    expect(onLoadMore).toHaveBeenCalled()
  })

  it('shows loading state', () => {
    const info = buildPaginationInfo(1, 24, 100)
    render(<LoadMore info={info} isLoading />)
    const btn = screen.getByRole('button', { name: /loading/i })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute('aria-busy', 'true')
  })

  it('uses custom load more and loading text', () => {
    const info = buildPaginationInfo(1, 24, 100)
    render(<LoadMore info={info} loadMoreText="Show more" loadingText="Fetching…" isLoading />)
    expect(screen.getByText(/fetching/i)).toBeInTheDocument()
  })
})

describe('JumpToPage', () => {
  it('renders input and Go button', () => {
    render(<JumpToPage totalPages={10} />)
    expect(screen.getByLabelText(/jump to page/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go/i })).toBeInTheDocument()
  })

  it('fires onChange with parsed page when submitted', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<JumpToPage totalPages={10} onChange={onChange} />)
    const input = screen.getByLabelText(/jump to page/i) as HTMLInputElement
    fireInput(input, '5')
    const btn = screen.getByRole('button', { name: /go/i })
    await user.click(btn)
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('does not fire onChange with invalid page', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<JumpToPage totalPages={10} onChange={onChange} />)
    const input = screen.getByLabelText(/jump to page/i) as HTMLInputElement
    fireInput(input, '99')
    const btn = screen.getByRole('button', { name: /go/i })
    await user.click(btn)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('displays currentPage', () => {
    render(<JumpToPage totalPages={10} currentPage={3} />)
    const input = screen.getByLabelText(/jump to page/i) as HTMLInputElement
    expect(input.value).toBe('3')
  })
})

describe('PaginationControl', () => {
  it('renders numbered pagination by default', () => {
    render(<PaginationControl page={1} pageSize={24} totalItems={100} />)
    expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument()
  })

  it('hides info when showInfo is false', () => {
    render(<PaginationControl page={1} pageSize={24} totalItems={100} showInfo={false} />)
    expect(screen.queryByText(/Showing/i)).not.toBeInTheDocument()
  })

  it('hides page size when showPageSize is false', () => {
    render(<PaginationControl page={1} pageSize={24} totalItems={100} onPageSizeChange={() => {}} showPageSize={false} />)
    expect(screen.queryByRole('combobox', { name: /items per page/i })).not.toBeInTheDocument()
  })

  it('renders load more layout when specified', () => {
    const loadMore = vi.fn()
    render(<PaginationControl page={1} pageSize={24} totalItems={100} layout="load-more" loadMore={loadMore} />)
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument()
  })

  it('renders jump to page when enabled', () => {
    render(<PaginationControl page={2} pageSize={10} totalItems={100} showJumpToPage />)
    expect(screen.getByLabelText(/jump to page/i)).toBeInTheDocument()
  })

  it('shows empty state when no items', () => {
    render(<PaginationControl page={1} pageSize={24} totalItems={0} />)
    expect(screen.getByText(/no results/i)).toBeInTheDocument()
  })

  it('fires onPageChange from numbered pagination', async () => {
    const onPageChange = vi.fn()
    const user = userEvent.setup()
    render(<PaginationControl page={1} pageSize={24} totalItems={100} onPageChange={onPageChange} />)
    const btn = screen.getByRole('button', { name: 'Go to page 2' })
    await user.click(btn)
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('fires onPageSizeChange when page size changes', async () => {
    const onPageSizeChange = vi.fn()
    const user = userEvent.setup()
    render(<PaginationControl page={1} pageSize={24} totalItems={100} onPageSizeChange={onPageSizeChange} />)
    const select = screen.getByRole('combobox', { name: /items per page/i }) as HTMLSelectElement
    await user.selectOptions(select, '48')
    expect(onPageSizeChange).toHaveBeenCalledWith(48)
  })
})

function fireInput(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
