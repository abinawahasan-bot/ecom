import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  CollectionCard,
  CollectionGrid,
  CollectionFeatured,
  CollectionBrowser,
  CollectionTabs,
  CollectionPanels,
  CollectionHeader,
  CollectionSelect,
} from './collections'
import { sampleCollections } from './sample-data'

const fw = sampleCollections[0]!
const essentials = sampleCollections[1]!
const atelier = sampleCollections[2]!

describe('CollectionCard', () => {
  it('renders link to collection', () => {
    render(<CollectionCard collection={fw} />)
    const links = screen.getAllByRole('link', { name: /fall/i })
    expect(links[0]).toHaveAttribute('href', '/collections/fall-winter-2026')
  })

  it('shows product count and season', () => {
    render(<CollectionCard collection={fw} />)
    expect(screen.getByText(/48 pieces/i)).toBeInTheDocument()
    expect(screen.getByText('FW26')).toBeInTheDocument()
  })

  it('renders featured badge for featured collections', () => {
    render(<CollectionCard collection={fw} />)
    expect(screen.getByText(/^Featured$/i)).toBeInTheDocument()
  })

  it('does not show featured badge when not featured', () => {
    render(<CollectionCard collection={atelier} />)
    expect(screen.queryByText(/^Featured$/i)).not.toBeInTheDocument()
  })

  it('feature variant shows hero image and product count', () => {
    render(<CollectionCard collection={fw} variant="feature" />)
    expect(screen.getByAltText(/FW26 hero/i)).toBeInTheDocument()
    expect(screen.getByText(/48 pieces/i)).toBeInTheDocument()
  })

  it('wide variant renders split layout', () => {
    render(<CollectionCard collection={fw} variant="wide" />)
    expect(screen.getByText(/fall \/ winter 2026/i)).toBeInTheDocument()
  })

  it('list variant shows tags', () => {
    render(<CollectionCard collection={fw} variant="list" />)
    expect(screen.getByText(/#new season/i)).toBeInTheDocument()
  })

  it('compact variant shows label and count', () => {
    render(<CollectionCard collection={fw} variant="compact" />)
    expect(screen.getByText(/fall \/ winter 2026/i)).toBeInTheDocument()
    expect(screen.getByText(/48 pieces/i)).toBeInTheDocument()
  })

  it('fires onSelect when clicked', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<CollectionCard collection={fw} onSelect={onSelect} />)
    const link = screen.getAllByRole('link', { name: /fall/i })[0]
    if (!link) throw new Error('no link')
    await user.click(link)
    expect(onSelect).toHaveBeenCalledWith(fw)
  })

  it('renders without image when no thumbnail', () => {
    const noImg = { ...fw } as Partial<typeof fw>
    delete noImg.thumbnail
    render(<CollectionCard collection={noImg as typeof fw} />)
    expect(screen.getByText(/no image/i)).toBeInTheDocument()
  })
})

describe('CollectionGrid', () => {
  it('renders all collections', () => {
    render(<CollectionGrid collections={sampleCollections} />)
    expect(screen.getAllByRole('link', { name: /fall/i })[0]).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /essentials/i })[0]).toBeInTheDocument()
  })

  it('shows empty label when no collections', () => {
    render(<CollectionGrid collections={[]} emptyLabel="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('renders heading when provided', () => {
    render(<CollectionGrid collections={sampleCollections} heading="All" headingId="g-h" />)
    expect(screen.getByRole('heading', { name: /all/i })).toHaveAttribute('id', 'g-h')
  })

  it('renders list variant', () => {
    render(<CollectionGrid collections={sampleCollections} variant="list" />)
    expect(screen.getByText(/#new season/i)).toBeInTheDocument()
  })

  it('renders compact variant', () => {
    render(<CollectionGrid collections={sampleCollections} variant="compact" />)
    expect(screen.getAllByText(/fall \/ winter 2026/i)[0]).toBeInTheDocument()
  })
})

describe('CollectionFeatured', () => {
  it('renders featured collection header', () => {
    render(<CollectionFeatured collection={fw} secondary={[essentials, atelier]} />)
    expect(screen.getByRole('heading', { name: /featured collection/i })).toBeInTheDocument()
    expect(screen.getByAltText(/FW26 hero/i)).toBeInTheDocument()
  })

  it('renders secondary collections when provided', () => {
    render(<CollectionFeatured collection={fw} secondary={[essentials, atelier]} />)
    expect(screen.getByAltText(/essentials hero/i)).toBeInTheDocument()
    expect(screen.getByAltText(/atelier hero/i)).toBeInTheDocument()
  })

  it('does not render secondary list when empty', () => {
    render(<CollectionFeatured collection={fw} />)
    expect(screen.getByAltText(/FW26 hero/i)).toBeInTheDocument()
  })
})

describe('CollectionBrowser', () => {
  it('renders featured section by default', () => {
    render(<CollectionBrowser collections={sampleCollections} />)
    expect(screen.getByRole('heading', { name: /featured collection/i })).toBeInTheDocument()
  })

  it('hides featured when showFeatured is false', () => {
    render(<CollectionBrowser collections={sampleCollections} showFeatured={false} />)
    expect(screen.queryByRole('heading', { name: /featured collection/i })).not.toBeInTheDocument()
  })

  it('shows tabs when showTabs is true', () => {
    render(<CollectionBrowser collections={sampleCollections} showTabs heading="All" />)
    expect(screen.getByRole('tablist')).toBeInTheDocument()
  })

  it('switches active tab', async () => {
    const user = userEvent.setup()
    render(<CollectionBrowser collections={sampleCollections} showTabs />)
    const tablist = screen.getByRole('tablist')
    const tabs = within(tablist).getAllByRole('tab')
    const firstTab = tabs[0]
    if (!firstTab) throw new Error('no tab')
    expect(firstTab).toHaveAttribute('aria-selected', 'true')
    const secondTab = tabs[1]
    if (!secondTab) throw new Error('no second tab')
    await user.click(secondTab)
    expect(secondTab).toHaveAttribute('aria-selected', 'true')
  })

  it('shows featured first when enabled', () => {
    render(<CollectionBrowser collections={sampleCollections} showFeaturedFirst />)
    const grid = screen.getAllByRole('list').find(el => el.querySelector('a[href^="/collections"]'))
    expect(grid).toBeInTheDocument()
  })

  it('renders heading when provided', () => {
    render(<CollectionBrowser collections={sampleCollections} heading="Collections" />)
    expect(screen.getByRole('heading', { name: /^Collections$/ })).toBeInTheDocument()
  })
})

describe('CollectionTabs', () => {
  it('renders all tabs', () => {
    render(<CollectionTabs collections={sampleCollections} />)
    expect(screen.getAllByRole('tab')).toHaveLength(sampleCollections.length)
  })

  it('marks default active tab', () => {
    render(<CollectionTabs collections={sampleCollections} defaultActiveId="col-essentials" />)
    const tabs = screen.getAllByRole('tab')
    const active = tabs.find(t => t.getAttribute('aria-selected') === 'true')
    expect(active).toHaveTextContent('Essentials')
  })

  it('marks controlled active tab', () => {
    render(<CollectionTabs collections={sampleCollections} activeId="col-atelier" />)
    const tabs = screen.getAllByRole('tab')
    const active = tabs.find(t => t.getAttribute('aria-selected') === 'true')
    expect(active).toHaveTextContent('Atelier Capsule')
  })

  it('fires onChange when tab clicked', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<CollectionTabs collections={sampleCollections} onChange={onChange} />)
    const tabs = screen.getAllByRole('tab')
    const second = tabs[1]
    if (!second) throw new Error('no second tab')
    await user.click(second)
    expect(onChange).toHaveBeenCalledWith(sampleCollections[1])
  })

  it('ArrowRight moves to next tab', async () => {
    const user = userEvent.setup()
    render(<CollectionTabs collections={sampleCollections} defaultActiveId="col-fw26" />)
    const tabs = screen.getAllByRole('tab')
    const first = tabs[0]
    if (!first) throw new Error('no first tab')
    first.focus()
    await user.keyboard('{ArrowRight}')
    const active = screen.getAllByRole('tab').find(t => t.getAttribute('aria-selected') === 'true')
    expect(active).toHaveTextContent('Essentials')
  })

  it('ArrowLeft moves to previous tab', async () => {
    const user = userEvent.setup()
    render(<CollectionTabs collections={sampleCollections} defaultActiveId="col-essentials" />)
    const tabs = screen.getAllByRole('tab')
    const second = tabs[1]
    if (!second) throw new Error('no second tab')
    second.focus()
    await user.keyboard('{ArrowLeft}')
    const active = screen.getAllByRole('tab').find(t => t.getAttribute('aria-selected') === 'true')
    expect(active).toHaveTextContent('Fall / Winter 2026')
  })

  it('Home moves to first tab', async () => {
    const user = userEvent.setup()
    render(<CollectionTabs collections={sampleCollections} defaultActiveId="col-atelier" />)
    const tabs = screen.getAllByRole('tab')
    const last = tabs[tabs.length - 1]
    if (!last) throw new Error('no last tab')
    last.focus()
    await user.keyboard('{Home}')
    const active = screen.getAllByRole('tab').find(t => t.getAttribute('aria-selected') === 'true')
    expect(active).toHaveTextContent('Fall / Winter 2026')
  })

  it('End moves to last tab', async () => {
    const user = userEvent.setup()
    render(<CollectionTabs collections={sampleCollections} />)
    const first = screen.getAllByRole('tab')[0]
    if (!first) throw new Error('no first tab')
    first.focus()
    await user.keyboard('{End}')
    const tabs = screen.getAllByRole('tab')
    const last = tabs[tabs.length - 1]
    expect(last).toHaveAttribute('aria-selected', 'true')
  })
})

describe('CollectionPanels', () => {
  it('renders only active panel', () => {
    render(
      <CollectionPanels
        collections={sampleCollections}
        activeId="col-fw26"
        renderPanel={c => <div data-testid={`panel-${c.id}`}>Panel {c.label}</div>}
      />,
    )
    const active = screen.getByTestId('panel-col-fw26')
    expect(active).toBeInTheDocument()
    expect(screen.queryByTestId('panel-col-essentials')).not.toBeInTheDocument()
  })

  it('hides all panels when no id matches', () => {
    render(
      <CollectionPanels
        collections={sampleCollections}
        activeId="does-not-exist"
        renderPanel={c => <div data-testid={`panel-${c.id}`}>Panel {c.label}</div>}
      />,
    )
    expect(screen.queryByTestId('panel-col-fw26')).not.toBeInTheDocument()
  })
})

describe('CollectionHeader', () => {
  it('renders title and description', () => {
    render(<CollectionHeader collection={fw} />)
    expect(screen.getByRole('heading', { name: /fall \/ winter 2026/i, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/seasonal collection/i)).toBeInTheDocument()
  })

  it('renders breadcrumbs when provided', () => {
    render(
      <CollectionHeader
        collection={fw}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Collections', href: '/collections' },
          { label: 'FW26' },
        ]}
      />,
    )
    const nav = screen.getByRole('navigation', { name: /breadcrumb/i })
    expect(within(nav).getByRole('link', { name: /home/i })).toHaveAttribute('href', '/')
    expect(within(nav).getByText('FW26')).toHaveAttribute('aria-current', 'page')
  })

  it('shows release date and curator', () => {
    render(<CollectionHeader collection={fw} />)
    expect(screen.getByText(/Released August 2026/i)).toBeInTheDocument()
    expect(screen.getByText(/Curated by Atelier Milan/i)).toBeInTheDocument()
  })
})

describe('CollectionSelect', () => {
  it('renders a select with all options', () => {
    render(<CollectionSelect collections={sampleCollections} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.options).toHaveLength(sampleCollections.length)
  })

  it('fires onChange when selection changes', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<CollectionSelect collections={sampleCollections} onChange={onChange} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    await user.selectOptions(select, 'col-atelier')
    expect(onChange).toHaveBeenCalledWith(atelier)
  })

  it('respects defaultValue', () => {
    render(<CollectionSelect collections={sampleCollections} defaultValue="col-essentials" />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.value).toBe('col-essentials')
  })

  it('respects controlled value', () => {
    render(<CollectionSelect collections={sampleCollections} value="col-fw26" />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.value).toBe('col-fw26')
  })
})
