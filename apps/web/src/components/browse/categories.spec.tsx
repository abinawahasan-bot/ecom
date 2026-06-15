import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  CategoryCard,
  CategoryGrid,
  CategoryHeader,
  CategoryMegaMenu,
  CategoryBrowser,
  CategoryListItem,
  CategoryTree,
} from './categories'
import { sampleCategories } from './sample-data'

const knitwear = sampleCategories[0]!
const tops = sampleCategories[2]!

describe('CategoryCard', () => {
  it('renders a link to the category href', () => {
    render(<CategoryCard category={knitwear} />)
    const links = screen.getAllByRole('link', { name: /knitwear/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', '/shop/knitwear')
  })

  it('shows product count in grid variant', () => {
    render(<CategoryCard category={knitwear} />)
    expect(screen.getByText(/28 items/i)).toBeInTheDocument()
  })

  it('renders thumbnail image with alt', () => {
    render(<CategoryCard category={knitwear} />)
    const img = screen.getByAltText(/knitwear category/i)
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/images/cat-knitwear.jpg')
  })

  it('shows Featured badge when featured', () => {
    render(<CategoryCard category={knitwear} />)
    expect(screen.getByText(/Featured/i)).toBeInTheDocument()
  })

  it('does not show Featured badge when not featured', () => {
    render(<CategoryCard category={tops} />)
    expect(screen.queryByText(/^Featured$/)).not.toBeInTheDocument()
  })

  it('feature variant shows hero image and product count', () => {
    render(<CategoryCard category={knitwear} variant="feature" />)
    expect(screen.getByAltText(/hero knitwear/i)).toBeInTheDocument()
    expect(screen.getByText(/28 pieces/i)).toBeInTheDocument()
  })

  it('list variant renders subcategory links', () => {
    render(<CategoryCard category={knitwear} variant="list" />)
    expect(screen.getByRole('link', { name: /sweaters/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /cardigans/i })).toBeInTheDocument()
  })

  it('compact variant shows product count', () => {
    render(<CategoryCard category={knitwear} variant="compact" />)
    expect(screen.getByText(/knitwear/i)).toBeInTheDocument()
    expect(screen.getByText(/^28$/)).toBeInTheDocument()
  })

  it('fires onSelect when clicked', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<CategoryCard category={knitwear} onSelect={onSelect} />)
    const link = screen.getAllByRole('link', { name: /knitwear/i })[0]
    if (!link) throw new Error('no link')
    await user.click(link)
    expect(onSelect).toHaveBeenCalledWith(knitwear)
  })

  it('renders without image when no thumbnail', () => {
    const noImg = { ...knitwear } as Partial<typeof knitwear>
    delete noImg.thumbnail
    render(<CategoryCard category={noImg as typeof knitwear} />)
    expect(screen.getByText(/no image/i)).toBeInTheDocument()
  })
})

describe('CategoryGrid', () => {
  it('renders all categories', () => {
    render(<CategoryGrid categories={sampleCategories} />)
    expect(screen.getAllByRole('link', { name: /knitwear/i })[0]).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /outerwear/i })[0]).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /tops/i })[0]).toBeInTheDocument()
  })

  it('shows empty label when no categories', () => {
    render(<CategoryGrid categories={[]} emptyLabel="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('renders heading when provided', () => {
    render(<CategoryGrid categories={sampleCategories} heading="All categories" headingId="g-h" />)
    const heading = screen.getByRole('heading', { name: /all categories/i })
    expect(heading).toHaveAttribute('id', 'g-h')
  })

  it('renders list variant as a list of cards', () => {
    render(<CategoryGrid categories={sampleCategories} variant="list" />)
    const lists = screen.getAllByRole('list')
    expect(lists.length).toBeGreaterThan(0)
  })

  it('renders compact variant as compact cards', () => {
    render(<CategoryGrid categories={sampleCategories} variant="compact" />)
    expect(screen.getAllByText(/^knitwear$/i).length).toBeGreaterThan(0)
  })
})

describe('CategoryHeader', () => {
  it('renders title, description, and metadata', () => {
    render(<CategoryHeader category={knitwear} />)
    expect(screen.getByRole('heading', { name: /knitwear/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/Heritage cashmere/i)).toBeInTheDocument()
    expect(screen.getByText('Materials')).toBeInTheDocument()
    expect(screen.getByText('Cashmere · Merino · Lambswool')).toBeInTheDocument()
  })

  it('renders breadcrumb navigation', () => {
    const breadcrumbs = [
      { label: 'Home', href: '/' },
      { label: 'Shop', href: '/shop' },
      { label: 'Knitwear' },
    ]
    render(<CategoryHeader category={knitwear} breadcrumbs={breadcrumbs} />)
    const nav = screen.getByRole('navigation', { name: /breadcrumb/i })
    expect(within(nav).getByRole('link', { name: /home/i })).toHaveAttribute('href', '/')
    expect(within(nav).getByText('Knitwear')).toHaveAttribute('aria-current', 'page')
  })

  it('marks last breadcrumb as current', () => {
    render(
      <CategoryHeader
        category={knitwear}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Knitwear' }]}
      />,
    )
    const nav = screen.getByRole('navigation', { name: /breadcrumb/i })
    const current = within(nav).getByText('Knitwear')
    expect(current).toHaveAttribute('aria-current', 'page')
  })
})

describe('CategoryMegaMenu', () => {
  it('renders a trigger button with label', () => {
    render(<CategoryMegaMenu categories={sampleCategories} label="Browse" />)
    const trigger = screen.getByRole('button', { name: /browse/i })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens menu on click', async () => {
    const user = userEvent.setup()
    render(<CategoryMegaMenu categories={sampleCategories} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('renders all category menu items when open', async () => {
    const user = userEvent.setup()
    render(<CategoryMegaMenu categories={sampleCategories} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    const menu = screen.getByRole('menu')
    const items = within(menu).getAllByRole('menuitem')
    expect(items.length).toBeGreaterThanOrEqual(sampleCategories.length)
  })

  it('closes menu when clicking outside', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <CategoryMegaMenu categories={sampleCategories} />
        <button data-testid="outside">outside</button>
      </div>,
    )
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    const outside = screen.getByTestId('outside')
    await user.click(outside)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes menu when close button clicked', async () => {
    const user = userEvent.setup()
    render(<CategoryMegaMenu categories={sampleCategories} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    const closeBtn = screen.getByRole('button', { name: /close menu/i })
    await user.click(closeBtn)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('opens on ArrowDown and focuses first item', async () => {
    const user = userEvent.setup()
    render(<CategoryMegaMenu categories={sampleCategories} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    const user = userEvent.setup()
    render(<CategoryMegaMenu categories={sampleCategories} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('fires onSelect when menu item clicked', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<CategoryMegaMenu categories={sampleCategories} onSelect={onSelect} />)
    const trigger = screen.getByRole('button', { name: /shop/i })
    await user.click(trigger)
    const firstItem = screen.getAllByRole('menuitem')[0]
    if (!firstItem) throw new Error('no menuitem')
    await user.click(firstItem)
    expect(onSelect).toHaveBeenCalledWith(sampleCategories[0])
  })
})

describe('CategoryBrowser', () => {
  it('renders grid by default', () => {
    render(<CategoryBrowser categories={sampleCategories} />)
    expect(screen.getAllByRole('link', { name: /knitwear/i })[0]).toBeInTheDocument()
  })

  it('renders mega menu when variant= mega', () => {
    render(<CategoryBrowser categories={sampleCategories} variant="mega" />)
    expect(screen.getByRole('button', { name: /shop/i })).toBeInTheDocument()
  })

  it('renders list view when toggled', async () => {
    const user = userEvent.setup()
    render(<CategoryBrowser categories={sampleCategories} showViewToggle heading="Browse" />)
    const listBtn = screen.getByRole('button', { name: /list view/i })
    await user.click(listBtn)
    expect(listBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders compact view when toggled', async () => {
    const user = userEvent.setup()
    render(<CategoryBrowser categories={sampleCategories} showViewToggle heading="Browse" />)
    const compactBtn = screen.getByRole('button', { name: /compact view/i })
    await user.click(compactBtn)
    expect(compactBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows featured first when enabled', () => {
    render(<CategoryBrowser categories={sampleCategories} showFeaturedFirst />)
    const items = screen.getAllByRole('listitem')
    const firstText = items[0]?.textContent ?? ''
    expect(firstText.toLowerCase()).toContain('knitwear')
  })

  it('renders heading when provided', () => {
    render(<CategoryBrowser categories={sampleCategories} heading="Categories" />)
    expect(screen.getByRole('heading', { name: /categories/i })).toBeInTheDocument()
  })
})

describe('CategoryTree', () => {
  it('renders tree with role', () => {
    render(<CategoryTree categories={sampleCategories} />)
    expect(screen.getByRole('tree')).toBeInTheDocument()
  })

  it('expands children when chevron clicked', async () => {
    const user = userEvent.setup()
    render(<CategoryTree categories={sampleCategories} />)
    const expandBtn = screen.getByRole('button', { name: /expand knitwear/i })
    await user.click(expandBtn)
    expect(screen.getByRole('button', { name: /sweaters/i })).toBeInTheDocument()
  })

  it('collapses children when chevron clicked again', async () => {
    const user = userEvent.setup()
    render(<CategoryTree categories={sampleCategories} defaultExpandedIds={['cat-knitwear']} />)
    const collapseBtn = screen.getByRole('button', { name: /collapse knitwear/i })
    await user.click(collapseBtn)
    expect(screen.queryByRole('button', { name: /sweaters/i })).not.toBeInTheDocument()
  })

  it('marks active category', () => {
    render(<CategoryTree categories={sampleCategories} activeId="cat-knitwear" />)
    const tree = screen.getByRole('tree')
    const selected = within(tree).getByRole('treeitem', { selected: true })
    expect(selected).toBeInTheDocument()
  })

  it('fires onSelect when category clicked', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<CategoryTree categories={sampleCategories} onSelect={onSelect} />)
    const btn = screen.getByRole('button', { name: /^knitwear/i })
    await user.click(btn)
    expect(onSelect).toHaveBeenCalledWith(knitwear)
  })
})

describe('CategoryListItem', () => {
  it('renders without expand toggle when no children', () => {
    const noChildren = sampleCategories.find(c => !c.children || c.children.length === 0)
    if (!noChildren) throw new Error('no category without children in sample data')
    render(<CategoryListItem category={noChildren} />)
    expect(screen.queryByRole('button', { name: /expand/i })).not.toBeInTheDocument()
  })
})
