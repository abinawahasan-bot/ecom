import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  ProductListing,
  filterItems,
  sortItems,
  type ProductListingItem,
  type ProductListingFilter,
} from './product-listing'

const items: ProductListingItem[] = [
  {
    id: 'p1',
    href: '/p/p1',
    title: 'Aura Sweater',
    price: { amount: 100, currency: 'USD' },
    images: [{ src: '/aura.jpg', alt: 'Aura' }],
    rating: { value: 4.5, count: 100 },
    categoryTags: ['sweater', 'merino'],
    isNew: true,
    createdAt: '2025-01-01',
    popularityRank: 1,
  },
  {
    id: 'p2',
    href: '/p/p2',
    title: 'Tundra Coat',
    price: { amount: 250, currency: 'USD' },
    images: [{ src: '/tundra.jpg', alt: 'Tundra' }],
    rating: { value: 4.8, count: 200 },
    categoryTags: ['coat'],
    isBestseller: true,
    createdAt: '2024-09-01',
    popularityRank: 2,
  },
  {
    id: 'p3',
    href: '/p/p3',
    title: 'Glacier Tee',
    price: { amount: 50, currency: 'USD' },
    images: [{ src: '/glacier.jpg', alt: 'Glacier' }],
    rating: { value: 4.0, count: 50 },
    categoryTags: ['tee'],
    outOfStock: true,
    createdAt: '2024-12-01',
    popularityRank: 3,
  },
]

const filters: ProductListingFilter[] = [
  {
    id: 'categoryTags',
    label: 'Category',
    type: 'checkbox',
    options: [
      { label: 'Sweater', value: 'sweater', count: 1 },
      { label: 'Coat', value: 'coat', count: 1 },
      { label: 'Tee', value: 'tee', count: 1 },
    ],
  },
  {
    id: 'price',
    label: 'Price',
    type: 'range',
    rangeMin: 0,
    rangeMax: 500,
    rangeStep: 10,
    unit: 'USD',
  },
  {
    id: 'isNew',
    label: 'New arrivals',
    type: 'radio',
    options: [{ label: 'New only', value: 'isNew' }],
  },
]

const sortOptions = [
  { id: 'featured', label: 'Featured', value: 'featured' },
  { id: 'price-asc', label: 'Price: low to high', value: 'price-asc' },
  { id: 'price-desc', label: 'Price: high to low', value: 'price-desc' },
  { id: 'rating-desc', label: 'Top rated', value: 'rating-desc' },
  { id: 'newest', label: 'Newest', value: 'newest' },
  { id: 'popularity', label: 'Most popular', value: 'popularity' },
  { id: 'title-asc', label: 'A–Z', value: 'title-asc' },
]

describe('ProductListing', () => {
  it('renders a section with the listing label', () => {
    render(<ProductListing items={items} />)
    expect(screen.getByTestId('product-listing')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /product listing/i })).toBeInTheDocument()
  })

  it('renders the result count', () => {
    render(<ProductListing items={items} />)
    expect(screen.getByTestId('result-count').textContent).toMatch(/3 products/i)
  })

  it('uses singular form for a single product', () => {
    const first = items[0]
    if (!first) throw new Error('expected first item')
    render(<ProductListing items={[first]} />)
    expect(screen.getByTestId('result-count').textContent).toMatch(/1 product/i)
  })

  it('renders a custom result count label when provided', () => {
    render(<ProductListing items={items} resultCountLabel="Showing 3 curated items" />)
    expect(screen.getByTestId('result-count').textContent).toMatch(/showing 3 curated items/i)
  })

  it('renders a product grid with the supplied items', () => {
    render(<ProductListing items={items} columns={3} />)
    const grid = screen.getByTestId('product-listing-grid')
    expect(grid).toBeInTheDocument()
    expect(grid.children.length).toBe(3)
  })

  it('renders filters in the sidebar', () => {
    render(<ProductListing items={items} filters={filters} />)
    expect(screen.getByText(/filter by/i)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /category/i })).toBeInTheDocument()
    expect(screen.getAllByText(/^Price$/i).length).toBeGreaterThan(0)
  })

  it('filters items by categoryTags when a checkbox is checked', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    const checkbox = screen.getByRole('group', { name: /category/i }).querySelector('input[type="checkbox"]') as HTMLElement
    await user.click(checkbox)
    expect(screen.getByTestId('result-count').textContent).toMatch(/1 product/i)
  })

  it('shows a "clear all" button when filters are active', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    const checkbox = screen.getByRole('group', { name: /category/i }).querySelector('input[type="checkbox"]') as HTMLElement
    await user.click(checkbox)
    expect(screen.getByText(/clear all/i)).toBeInTheDocument()
  })

  it('clears all filters when the "Clear all" button is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    const checkbox = screen.getByRole('group', { name: /category/i }).querySelector('input[type="checkbox"]') as HTMLElement
    await user.click(checkbox)
    await user.click(screen.getByText(/clear all/i))
    expect(screen.getByTestId('result-count').textContent).toMatch(/3 products/i)
  })

  it('shows an empty state when no items match the filters', () => {
    render(
      <ProductListing
        items={items}
        filters={filters}
        activeFilterValues={{ price: [1000, 2000] }}
      />,
    )
    expect(screen.getByText(/no products match/i)).toBeInTheDocument()
  })

  it('renders the sort select with the supplied sort options', () => {
    render(<ProductListing items={items} sortOptions={sortOptions} />)
    const select = screen.getByTestId('sort-select')
    expect(select).toBeInTheDocument()
    expect(screen.getByText(/price: low to high/i)).toBeInTheDocument()
  })

  it('changes the sort order when a new sort option is selected', async () => {
    const user = userEvent.setup()
    const onSort = vi.fn()
    render(<ProductListing items={items} sortOptions={sortOptions} initialSort="featured" onSortChange={onSort} />)
    const select = screen.getByTestId('sort-select')
    await user.selectOptions(select, 'price-asc')
    expect(onSort).toHaveBeenCalledWith('price-asc')
  })

  it('renders the page-size select when configured', async () => {
    render(
      <ProductListing
        items={items}
        pageSizeOptions={[6, 12, 24]}
        onPageSizeChange={vi.fn()}
      />,
    )
    expect(screen.getByTestId('page-size-select')).toBeInTheDocument()
  })

  it('renders pagination when total pages is greater than 1', () => {
    render(
      <ProductListing
        items={items}
        pagination={{ page: 1, pageSize: 1, totalItems: 3, totalPages: 3 }}
        onPageChange={vi.fn()}
      />,
    )
    expect(screen.getByTestId('pagination')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^page \d+$/i })).toHaveLength(3)
  })

  it('marks the current page in pagination with aria-current', () => {
    render(
      <ProductListing
        items={items}
        pagination={{ page: 2, pageSize: 1, totalItems: 3, totalPages: 3 }}
        onPageChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /page 2/i })).toHaveAttribute('aria-current', 'page')
  })

  it('calls onPageChange when a pagination button is clicked', async () => {
    const user = userEvent.setup()
    const onPage = vi.fn()
    render(
      <ProductListing
        items={items}
        pagination={{ page: 1, pageSize: 1, totalItems: 3, totalPages: 3 }}
        onPageChange={onPage}
      />,
    )
    await user.click(screen.getByRole('button', { name: /page 3/i }))
    expect(onPage).toHaveBeenCalledWith(3)
  })

  it('disables previous page button on the first page', () => {
    render(
      <ProductListing
        items={items}
        pagination={{ page: 1, pageSize: 1, totalItems: 3, totalPages: 3 }}
        onPageChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled()
  })

  it('disables next page button on the last page', () => {
    render(
      <ProductListing
        items={items}
        pagination={{ page: 3, pageSize: 1, totalItems: 3, totalPages: 3 }}
        onPageChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled()
  })

  it('renders a list view when viewMode is list', () => {
    render(<ProductListing items={items} viewMode="list" defaultViewMode="list" />)
    expect(screen.getByTestId('product-listing-list')).toBeInTheDocument()
  })

  it('does not render the filter sidebar when showFilters is false', () => {
    render(<ProductListing items={items} filters={filters} showFilters={false} />)
    expect(screen.queryByText(/filter by/i)).not.toBeInTheDocument()
  })

  it('calls onQuickAdd with the item id when quick add is clicked', async () => {
    const user = userEvent.setup()
    const onQuickAdd = vi.fn()
    render(<ProductListing items={items} onQuickAdd={onQuickAdd} />)
    const buttons = screen.getAllByRole('button', { name: /quick add/i })
    const firstBtn = buttons[0]
    if (!firstBtn) throw new Error('expected quick add button')
    await user.click(firstBtn)
    expect(onQuickAdd).toHaveBeenCalledWith('p1')
  })

  it('calls onToggleWishlist with the item id when wishlist toggle is clicked', async () => {
    const user = userEvent.setup()
    const onWish = vi.fn()
    render(<ProductListing items={items} onToggleWishlist={onWish} />)
    const buttons = screen.getAllByRole('button', { name: /add .* to wishlist/i })
    const firstBtn = buttons[0]
    if (!firstBtn) throw new Error('expected wishlist button')
    await user.click(firstBtn)
    expect(onWish).toHaveBeenCalledWith('p1')
  })

  it('renders the mobile filter toggle and opens the drawer when clicked', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    await user.click(screen.getByTestId('mobile-filter-toggle'))
    expect(screen.getByRole('dialog', { name: /filters/i })).toBeInTheDocument()
  })

  it('closes the mobile drawer with the close button', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    await user.click(screen.getByTestId('mobile-filter-toggle'))
    const dialog = screen.getByRole('dialog', { name: /filters/i })
    const closeBtn = dialog.querySelector('button[aria-label="Close filters"]') as HTMLElement
    await user.click(closeBtn)
    expect(dialog).toHaveAttribute('hidden')
  })

  it('reflects externally-controlled view mode changes', async () => {
    const user = userEvent.setup()
    const onView = vi.fn()
    render(<ProductListing items={items} viewMode="grid" onViewModeChange={onView} />)
    await user.click(screen.getByRole('button', { name: /list view/i }))
    expect(onView).toHaveBeenCalledWith('list')
  })

  it('reflects externally-controlled filter values', () => {
    render(
      <ProductListing
        items={items}
        filters={filters}
        activeFilterValues={{ categoryTags: ['sweater'] }}
      />,
    )
    expect(screen.getByTestId('result-count').textContent).toMatch(/1 product/i)
  })

  it('calls onFilterChange when a filter is changed', async () => {
    const user = userEvent.setup()
    const onFilter = vi.fn()
    render(
      <ProductListing
        items={items}
        filters={filters}
        onFilterChange={onFilter}
      />,
    )
    const checkbox = screen.getByRole('group', { name: /category/i }).querySelector('input[type="checkbox"]') as HTMLElement
    await user.click(checkbox)
    expect(onFilter).toHaveBeenCalledWith('categoryTags', expect.arrayContaining(['sweater']))
  })

  it('fires onFilterChange with null when an active filter chip is removed', async () => {
    const user = userEvent.setup()
    const onFilter = vi.fn()
    render(
      <ProductListing
        items={items}
        filters={filters}
        activeFilterValues={{ categoryTags: ['sweater'] }}
        onFilterChange={onFilter}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove category filter/i }))
    expect(onFilter).toHaveBeenCalledWith('categoryTags', null)
  })

  it('reflects the externally-controlled current sort', () => {
    render(
      <ProductListing
        items={items}
        sortOptions={sortOptions}
        initialSort="price-asc"
      />,
    )
    const select = screen.getByTestId('sort-select') as HTMLSelectElement
    expect(select.value).toBe('price-asc')
  })

  it('renders a custom empty state when no items match', () => {
    render(
      <ProductListing
        items={[]}
        emptyState={<span>No matching products — try a different filter</span>}
      />,
    )
    expect(screen.getByText(/try a different filter/i)).toBeInTheDocument()
  })

  it('shows an active filter chip after a filter is selected', async () => {
    const user = userEvent.setup()
    render(<ProductListing items={items} filters={filters} />)
    const checkbox = screen.getByRole('group', { name: /category/i }).querySelector('input[type="checkbox"]') as HTMLElement
    await user.click(checkbox)
    expect(screen.getByTestId('active-filters').textContent).toMatch(/sweater/i)
  })

  it('renders custom default values for filters', () => {
    render(
      <ProductListing
        items={items}
        filters={[
          { id: 'inStock', label: 'Availability', type: 'radio', options: [{ label: 'In stock', value: 'inStock' }], defaultValue: 'inStock' },
        ]}
      />,
    )
    expect(screen.getByTestId('result-count').textContent).toMatch(/2 products/i)
  })

  it('hides filters sidebar when filters array is empty', () => {
    render(<ProductListing items={items} filters={[]} />)
    expect(screen.queryByText(/^Category$/i)).not.toBeInTheDocument()
  })
})

describe('filterItems', () => {
  it('returns the items when no filter values are set', () => {
    expect(filterItems(items, filters, {})).toEqual(items)
  })

  it('filters by category tag array', () => {
    const result = filterItems(items, filters, { categoryTags: ['sweater'] })
    expect(result).toHaveLength(1)
    const first = result[0]
    if (!first) throw new Error('expected first result')
    expect(first.id).toBe('p1')
  })

  it('filters by price range', () => {
    const result = filterItems(items, filters, { price: [50, 150] })
    expect(result.map(i => i.id)).toEqual(['p1', 'p3'])
  })

  it('filters out of stock items when inStock is selected', () => {
    const f: ProductListingFilter[] = [{ id: 'inStock', label: 'Avail', type: 'radio', options: [{ label: 'In stock', value: 'inStock' }] }]
    const result = filterItems(items, f, { inStock: 'inStock' })
    expect(result).toHaveLength(2)
  })

  it('filters new items when isNew is selected', () => {
    const f: ProductListingFilter[] = [{ id: 'isNew', label: 'New', type: 'radio', options: [{ label: 'New only', value: 'isNew' }] }]
    const result = filterItems(items, f, { isNew: 'isNew' })
    expect(result).toHaveLength(1)
  })

  it('filters bestsellers when isBestseller is selected', () => {
    const f: ProductListingFilter[] = [{ id: 'isBestseller', label: 'Best', type: 'radio', options: [{ label: 'Best', value: 'isBestseller' }] }]
    const result = filterItems(items, f, { isBestseller: 'isBestseller' })
    expect(result).toHaveLength(1)
  })
})

describe('sortItems', () => {
  it('sorts by price ascending', () => {
    const result = sortItems(items, 'price-asc')
    expect(result.map(i => i.id)).toEqual(['p3', 'p1', 'p2'])
  })

  it('sorts by price descending', () => {
    const result = sortItems(items, 'price-desc')
    expect(result.map(i => i.id)).toEqual(['p2', 'p1', 'p3'])
  })

  it('sorts by rating descending', () => {
    const result = sortItems(items, 'rating-desc')
    expect(result.map(i => i.id)).toEqual(['p2', 'p1', 'p3'])
  })

  it('sorts by newest createdAt first', () => {
    const result = sortItems(items, 'newest')
    expect(result.map(i => i.id)).toEqual(['p1', 'p3', 'p2'])
  })

  it('sorts by popularity rank ascending', () => {
    const result = sortItems(items, 'popularity')
    expect(result.map(i => i.id)).toEqual(['p1', 'p2', 'p3'])
  })

  it('sorts by title ascending', () => {
    const result = sortItems(items, 'title-asc')
    expect(result.map(i => i.id)).toEqual(['p1', 'p3', 'p2'])
  })

  it('returns items unchanged for an unknown sort key', () => {
    const result = sortItems(items, 'unknown')
    expect(result).toEqual(items)
  })
})
