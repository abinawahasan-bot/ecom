import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  SortMenu,
  SortTabs,
  SortSegmented,
  SortSelect,
  SortDirectionToggle,
} from './sorting'
import { sampleSortOptions } from './sample-data'

describe('SortMenu (dropdown)', () => {
  it('renders trigger with current selection', () => {
    render(<SortMenu options={sampleSortOptions} defaultValue="price-asc" />)
    const trigger = screen.getByRole('button', { name: /sort by.*price: low to high/i })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens menu on click', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('lists all options when open', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    const menu = screen.getByRole('menu')
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items).toHaveLength(sampleSortOptions.length)
  })

  it('marks current option as checked', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} defaultValue="popularity" />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    const checked = screen.getByRole('menuitemradio', { checked: true })
    expect(checked).toHaveTextContent(/most popular/i)
  })

  it('fires onChange when option clicked', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} onChange={onChange} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    const opt = screen.getByRole('menuitemradio', { name: /price: low to high/i })
    await user.click(opt)
    expect(onChange).toHaveBeenCalledWith('price-asc', 'asc')
  })

  it('closes menu when option selected', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    const opt = screen.getByRole('menuitemradio', { name: /price: low to high/i })
    await user.click(opt)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes menu on Escape', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes menu when clicking outside', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <SortMenu options={sampleSortOptions} />
        <button data-testid="outside">outside</button>
      </div>,
    )
    const trigger = screen.getByRole('button', { name: /sort by/i })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(screen.getByTestId('outside'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('ArrowDown opens menu', async () => {
    const user = userEvent.setup()
    render(<SortMenu options={sampleSortOptions} />)
    const trigger = screen.getByRole('button', { name: /sort by/i })
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('respects controlled value', () => {
    render(<SortMenu options={sampleSortOptions} value="price-desc" />)
    expect(screen.getByText(/price: high to low/i)).toBeInTheDocument()
  })

  it('shows direction toggle when option has multiple allowed directions', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const optionsWithMulti: typeof sampleSortOptions = [
      { id: 'x', label: 'Custom', value: 'price-asc', allowedDirections: ['asc', 'desc'] },
    ]
    render(<SortMenu options={optionsWithMulti} onChange={onChange} />)
    const dirBtn = screen.getByRole('button', { name: /sort descending/i })
    expect(dirBtn).toBeInTheDocument()
    await user.click(dirBtn)
    expect(onChange).toHaveBeenCalledWith('price-asc', 'asc')
  })

  it('toggles direction with sort ascending button', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const optionsWithMulti: typeof sampleSortOptions = [
      { id: 'x', label: 'Custom', value: 'price-asc', allowedDirections: ['asc', 'desc'] },
    ]
    render(<SortMenu options={optionsWithMulti} onChange={onChange} />)
    const dirBtn = screen.getByRole('button', { name: /sort descending/i })
    await user.click(dirBtn)
    expect(onChange).toHaveBeenCalledWith('price-asc', 'asc')
  })
})

describe('SortTabs', () => {
  it('renders tabs for all options', () => {
    render(<SortTabs options={sampleSortOptions} />)
    expect(screen.getByRole('tablist')).toBeInTheDocument()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(sampleSortOptions.length)
  })

  it('marks default tab as selected', () => {
    render(<SortTabs options={sampleSortOptions} defaultValue="newest" />)
    const tabs = screen.getAllByRole('tab')
    const selected = tabs.find(t => t.getAttribute('aria-selected') === 'true')
    expect(selected).toHaveTextContent(/newest/i)
  })

  it('fires onChange when tab clicked', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SortTabs options={sampleSortOptions} onChange={onChange} />)
    const tabs = screen.getAllByRole('tab')
    const second = tabs[1]
    if (!second) throw new Error('no second tab')
    await user.click(second)
    expect(onChange).toHaveBeenCalledWith(sampleSortOptions[1]?.value)
  })
})

describe('SortSegmented', () => {
  it('renders radio group', () => {
    render(<SortSegmented options={sampleSortOptions} />)
    expect(screen.getByRole('group')).toBeInTheDocument()
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(sampleSortOptions.length)
  })

  it('marks default as checked', () => {
    render(<SortSegmented options={sampleSortOptions} defaultValue="rating-desc" />)
    const checked = screen.getByRole('radio', { checked: true })
    expect(checked).toHaveTextContent(/top rated/i)
  })

  it('fires onChange when radio clicked', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SortSegmented options={sampleSortOptions} onChange={onChange} />)
    const radios = screen.getAllByRole('radio')
    const second = radios[1]
    if (!second) throw new Error('no second radio')
    await user.click(second)
    expect(onChange).toHaveBeenCalledWith(sampleSortOptions[1]?.value)
  })
})

describe('SortSelect', () => {
  it('renders select with all options', () => {
    render(<SortSelect options={sampleSortOptions} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.options).toHaveLength(sampleSortOptions.length)
  })

  it('fires onChange when selection changes', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SortSelect options={sampleSortOptions} onChange={onChange} />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    await user.selectOptions(select, 'price-desc')
    expect(onChange).toHaveBeenCalledWith('price-desc')
  })

  it('respects defaultValue', () => {
    render(<SortSelect options={sampleSortOptions} defaultValue="popularity" />)
    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.value).toBe('popularity')
  })
})

describe('SortDirectionToggle', () => {
  it('renders with default direction', () => {
    render(<SortDirectionToggle />)
    const btn = screen.getByRole('button', { name: /sort direction/i })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    expect(btn).toHaveTextContent(/descending/i)
  })

  it('toggles direction on click', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SortDirectionToggle onChange={onChange} />)
    const btn = screen.getByRole('button', { name: /sort direction/i })
    await user.click(btn)
    expect(onChange).toHaveBeenCalledWith('asc')
  })

  it('respects controlled direction', () => {
    render(<SortDirectionToggle direction="asc" />)
    const btn = screen.getByRole('button', { name: /sort direction/i })
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    expect(btn).toHaveTextContent(/ascending/i)
  })

  it('toggles back to desc when clicked again', async () => {
    const user = userEvent.setup()
    render(<SortDirectionToggle defaultDirection="asc" />)
    const btn = screen.getByRole('button', { name: /sort direction/i })
    await user.click(btn)
    expect(btn).toHaveTextContent(/descending/i)
  })
})
