import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  FilterGroupSection,
  FilterPanel,
  FilterChips,
  FilterMobile,
  getActiveChips,
  getOptionLabel,
} from './filters'
import { sampleFilterGroups } from './sample-data'

const categoryGroup = sampleFilterGroups[0]!
const colorGroup = sampleFilterGroups[1]!
const sizeGroup = sampleFilterGroups[2]!
const priceGroup = sampleFilterGroups[3]!

describe('getOptionLabel', () => {
  it('returns the option label', () => {
    expect(getOptionLabel(categoryGroup, 'knitwear')).toBe('Knitwear')
  })

  it('returns the value when option not found', () => {
    expect(getOptionLabel(categoryGroup, 'unknown')).toBe('unknown')
  })
})

describe('getActiveChips', () => {
  it('returns empty when no values', () => {
    expect(getActiveChips(sampleFilterGroups, {})).toEqual([])
  })

  it('returns chips for checkbox values', () => {
    const chips = getActiveChips(sampleFilterGroups, { category: ['knitwear', 'tops'] })
    expect(chips).toHaveLength(2)
    expect(chips[0]).toMatchObject({ groupId: 'category', optionValue: 'knitwear' })
  })

  it('returns chip for range value', () => {
    const chips = getActiveChips(sampleFilterGroups, { price: [50, 200] })
    expect(chips[0]).toMatchObject({ groupId: 'price' })
    expect(chips[0]?.label).toContain('50')
    expect(chips[0]?.label).toContain('200')
  })

  it('returns chip for rating value', () => {
    const chips = getActiveChips(sampleFilterGroups, { rating: '4' })
    expect(chips[0]?.label).toContain('4★')
  })

  it('returns single chip for radio value', () => {
    const chips = getActiveChips(sampleFilterGroups, { rating: '3' })
    expect(chips).toHaveLength(1)
  })
})

describe('FilterGroupSection', () => {
  it('renders group label', () => {
    render(<FilterGroupSection group={categoryGroup} value={null} onChange={() => {}} />)
    expect(screen.getByText(/^Category/i)).toBeInTheDocument()
  })

  it('renders all options', () => {
    render(<FilterGroupSection group={categoryGroup} value={null} onChange={() => {}} />)
    expect(screen.getByText('Knitwear')).toBeInTheDocument()
    expect(screen.getByText('Outerwear')).toBeInTheDocument()
  })

  it('renders option counts when showCount is true', () => {
    render(<FilterGroupSection group={categoryGroup} value={null} onChange={() => {}} />)
    expect(screen.getByText('(28)')).toBeInTheDocument()
  })

  it('collapses and expands on click', async () => {
    const user = userEvent.setup()
    render(<FilterGroupSection group={categoryGroup} value={null} onChange={() => {}} />)
    const toggle = screen.getByRole('button', { name: /category/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('fires onChange when checkbox toggled', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<FilterGroupSection group={categoryGroup} value={null} onChange={onChange} />)
    const cb = screen.getByRole('checkbox', { name: /knitwear/i })
    await user.click(cb)
    expect(onChange).toHaveBeenCalledWith(['knitwear'])
  })

  it('fires onChange with null when last option unchecked', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<FilterGroupSection group={categoryGroup} value={['knitwear']} onChange={onChange} />)
    const cb = screen.getByRole('checkbox', { name: /knitwear/i })
    await user.click(cb)
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('renders color swatches with sr-only checkbox inputs', () => {
    render(<FilterGroupSection group={colorGroup} value={null} onChange={() => {}} />)
    const blackSwatch = screen.getByLabelText('Black')
    expect(blackSwatch).toBeInTheDocument()
    expect(blackSwatch).toHaveAttribute('type', 'checkbox')
  })

  it('renders size buttons with aria-pressed', () => {
    render(<FilterGroupSection group={sizeGroup} value={null} onChange={() => {}} />)
    const xsBtn = screen.getByRole('button', { name: /^XS$/ })
    expect(xsBtn).toHaveAttribute('aria-pressed', 'false')
  })

  it('toggles size button', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<FilterGroupSection group={sizeGroup} value={null} onChange={onChange} />)
    const xsBtn = screen.getByRole('button', { name: /^XS$/ })
    await user.click(xsBtn)
    expect(onChange).toHaveBeenCalledWith(['xs'])
  })

  it('marks selected sizes with aria-pressed=true', () => {
    render(<FilterGroupSection group={sizeGroup} value={['xs', 's']} onChange={() => {}} />)
    const xsBtn = screen.getByRole('button', { name: /^XS$/ })
    const sBtn = screen.getByRole('button', { name: /^S$/ })
    expect(xsBtn).toHaveAttribute('aria-pressed', 'true')
    expect(sBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders range sliders for range type', () => {
    render(<FilterGroupSection group={priceGroup} value={null} onChange={() => {}} />)
    expect(screen.getByLabelText(/minimum price/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/maximum price/i)).toBeInTheDocument()
  })

  it('fires onChange when range slider moves', async () => {
    const onChange = vi.fn()
    render(<FilterGroupSection group={priceGroup} value={[0, 1000]} onChange={onChange} />)
    const minSlider = screen.getByLabelText(/minimum price/i) as HTMLInputElement
    fireChange(minSlider, 100)
    expect(onChange).toHaveBeenCalledWith([100, 1000])
  })

  it('shows search input when showSearch is true', () => {
    render(<FilterGroupSection group={sampleFilterGroups[4]!} value={null} onChange={() => {}} />)
    const search = screen.getByPlaceholderText(/search materials/i)
    expect(search).toBeInTheDocument()
  })

  it('filters options by search query', async () => {
    const user = userEvent.setup()
    render(<FilterGroupSection group={sampleFilterGroups[4]!} value={null} onChange={() => {}} />)
    const search = screen.getByPlaceholderText(/search materials/i)
    await user.type(search, 'cash')
    expect(screen.getByText('Cashmere')).toBeInTheDocument()
    expect(screen.queryByText('Merino wool')).not.toBeInTheDocument()
  })

  it('shows no matches when search yields nothing', async () => {
    const user = userEvent.setup()
    render(<FilterGroupSection group={sampleFilterGroups[4]!} value={null} onChange={() => {}} />)
    const search = screen.getByPlaceholderText(/search materials/i)
    await user.type(search, 'zzz')
    expect(screen.getByText(/no matches/i)).toBeInTheDocument()
  })

  it('shows selected count next to label', () => {
    render(<FilterGroupSection group={categoryGroup} value={['knitwear', 'tops']} onChange={() => {}} />)
    expect(screen.getByText(/\(2\)/)).toBeInTheDocument()
  })

  it('handles radio type with single value', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const ratingGroup = sampleFilterGroups[5]!
    render(<FilterGroupSection group={ratingGroup} value={null} onChange={onChange} />)
    const fourStar = screen.getByRole('radio', { name: /4 stars and up/i })
    await user.click(fourStar)
    expect(onChange).toHaveBeenCalledWith('4')
  })

  it('disabled options cannot be toggled', async () => {
    const onChange = vi.fn()
    render(<FilterGroupSection group={sizeGroup} value={null} onChange={onChange} />)
    const xxlBtn = screen.getByRole('button', { name: /^XXL$/ })
    expect(xxlBtn).toBeDisabled()
  })
})

describe('FilterPanel', () => {
  it('renders all groups', () => {
    render(<FilterPanel groups={sampleFilterGroups} />)
    expect(screen.getByText('Category')).toBeInTheDocument()
    expect(screen.getByText('Color')).toBeInTheDocument()
    expect(screen.getByText('Size')).toBeInTheDocument()
  })

  it('shows active count when filters applied', () => {
    render(<FilterPanel groups={sampleFilterGroups} defaultValues={{ category: ['knitwear'] }} />)
    const heading = screen.getByRole('heading', { name: /filters/i })
    expect(heading.textContent).toContain('(1)')
  })

  it('shows Clear all when filters applied', () => {
    render(<FilterPanel groups={sampleFilterGroups} defaultValues={{ category: ['knitwear'] }} />)
    expect(screen.getByRole('button', { name: /clear all/i })).toBeInTheDocument()
  })

  it('hides Clear all when no filters', () => {
    render(<FilterPanel groups={sampleFilterGroups} />)
    expect(screen.queryByRole('button', { name: /clear all/i })).not.toBeInTheDocument()
  })

  it('Clear all button clears values', async () => {
    const user = userEvent.setup()
    render(<FilterPanel groups={sampleFilterGroups} defaultValues={{ category: ['knitwear'] }} />)
    const clearBtn = screen.getByRole('button', { name: /clear all/i })
    await user.click(clearBtn)
    expect(screen.queryByRole('button', { name: /clear all/i })).not.toBeInTheDocument()
  })

  it('fires onChange with new value', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<FilterPanel groups={sampleFilterGroups} onChange={onChange} />)
    const cb = screen.getByRole('checkbox', { name: /knitwear/i })
    await user.click(cb)
    expect(onChange).toHaveBeenCalledWith('category', ['knitwear'])
  })

  it('respects controlled values', () => {
    const onChange = vi.fn()
    render(<FilterPanel groups={sampleFilterGroups} values={{ category: ['knitwear'] }} onChange={onChange} />)
    const cb = screen.getByRole('checkbox', { name: /knitwear/i }) as HTMLInputElement
    expect(cb.checked).toBe(true)
  })

  it('fires onClearAll when Clear all clicked', async () => {
    const onClearAll = vi.fn()
    const user = userEvent.setup()
    render(<FilterPanel groups={sampleFilterGroups} defaultValues={{ category: ['knitwear'] }} onClearAll={onClearAll} />)
    const clearBtn = screen.getByRole('button', { name: /clear all/i })
    await user.click(clearBtn)
    expect(onClearAll).toHaveBeenCalled()
  })
})

describe('FilterChips', () => {
  const sampleChips = [
    { groupId: 'category', optionValue: 'knitwear', label: 'Category: Knitwear' },
    { groupId: 'size', optionValue: 'm', label: 'Size: M' },
  ]

  it('renders nothing when empty and no emptyLabel', () => {
    const { container } = render(<FilterChips chips={[]} onRemove={() => {}} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders emptyLabel when empty', () => {
    render(<FilterChips chips={[]} onRemove={() => {}} emptyLabel="No filters" />)
    expect(screen.getByText('No filters')).toBeInTheDocument()
  })

  it('renders all chips', () => {
    render(<FilterChips chips={sampleChips} onRemove={() => {}} />)
    expect(screen.getByText('Category: Knitwear')).toBeInTheDocument()
    expect(screen.getByText('Size: M')).toBeInTheDocument()
  })

  it('fires onRemove when chip clicked', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(<FilterChips chips={sampleChips} onRemove={onRemove} />)
    const chip = screen.getByRole('button', { name: /remove category: knitwear/i })
    await user.click(chip)
    expect(onRemove).toHaveBeenCalledWith(sampleChips[0])
  })

  it('renders Clear all when onClearAll provided', () => {
    render(<FilterChips chips={sampleChips} onRemove={() => {}} onClearAll={() => {}} />)
    expect(screen.getByRole('button', { name: /clear all/i })).toBeInTheDocument()
  })

  it('fires onClearAll when Clear all clicked', async () => {
    const onClearAll = vi.fn()
    const user = userEvent.setup()
    render(<FilterChips chips={sampleChips} onRemove={() => {}} onClearAll={onClearAll} />)
    const btn = screen.getByRole('button', { name: /clear all/i })
    await user.click(btn)
    expect(onClearAll).toHaveBeenCalled()
  })
})

describe('FilterMobile', () => {
  it('renders a trigger button', () => {
    render(<FilterMobile groups={sampleFilterGroups} />)
    expect(screen.getByRole('button', { name: /filters/i })).toBeInTheDocument()
  })

  it('opens modal on trigger click', async () => {
    const user = userEvent.setup()
    render(<FilterMobile groups={sampleFilterGroups} />)
    const trigger = screen.getByRole('button', { name: /filters/i })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows active count badge on trigger', () => {
    render(<FilterMobile groups={sampleFilterGroups} defaultValues={{ category: ['knitwear', 'tops'] }} />)
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('renders custom trigger', () => {
    render(
      <FilterMobile
        groups={sampleFilterGroups}
        trigger={<span>Custom trigger</span>}
      />,
    )
    expect(screen.getByText('Custom trigger')).toBeInTheDocument()
  })

  it('Apply button fires onApply with current values and closes modal', async () => {
    const onApply = vi.fn()
    const user = userEvent.setup()
    render(
      <FilterMobile
        groups={sampleFilterGroups}
        defaultValues={{ category: ['knitwear'] }}
        onApply={onApply}
      />,
    )
    const trigger = screen.getByRole('button', { name: /filters/i })
    await user.click(trigger)
    const applyBtn = screen.getByRole('button', { name: /apply \(1\)/i })
    await user.click(applyBtn)
    expect(onApply).toHaveBeenCalledWith({ category: ['knitwear'] })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Clear button in modal clears values', async () => {
    const user = userEvent.setup()
    render(
      <FilterMobile
        groups={sampleFilterGroups}
        defaultValues={{ category: ['knitwear'] }}
      />,
    )
    const trigger = screen.getByRole('button', { name: /filters/i })
    await user.click(trigger)
    const clearBtn = within(screen.getByRole('dialog')).getByRole('button', { name: /^Clear$/i })
    await user.click(clearBtn)
    const cb = within(screen.getByRole('dialog')).getByRole('checkbox', { name: /knitwear/i }) as HTMLInputElement
    expect(cb.checked).toBe(false)
  })

  it('renders result count in description', async () => {
    const user = userEvent.setup()
    render(<FilterMobile groups={sampleFilterGroups} resultCount={42} />)
    const trigger = screen.getByRole('button', { name: /filters/i })
    await user.click(trigger)
    expect(screen.getByText(/42 results/i)).toBeInTheDocument()
  })
})

function fireChange(el: HTMLInputElement, value: number) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, String(value))
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
