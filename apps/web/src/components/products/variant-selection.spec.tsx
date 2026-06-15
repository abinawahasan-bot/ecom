import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  VariantSelection,
  QuantityStepper,
  findOption,
  isVariantAvailable,
  type ProductVariantGroup,
} from './variant-selection'

const colorGroup: ProductVariantGroup = {
  id: 'color',
  name: 'Color',
  type: 'color',
  options: [
    { id: 'c1', label: 'Slate', value: 'slate', swatch: '#3b3f46', inStock: true },
    { id: 'c2', label: 'Bone', value: 'bone', swatch: '#f5f0e8', inStock: true },
    { id: 'c3', label: 'Olive', value: 'olive', swatch: '#5b6a3a', inStock: false },
  ],
}

const sizeGroup: ProductVariantGroup = {
  id: 'size',
  name: 'Size',
  displayName: 'Size',
  type: 'size',
  options: [
    { id: 'xs', label: 'XS', value: 'xs', inStock: true, availableCount: 5 },
    { id: 's', label: 'S', value: 's', inStock: true, availableCount: 12 },
    { id: 'm', label: 'M', value: 'm', inStock: true, lowStock: true, availableCount: 2 },
    { id: 'l', label: 'L', value: 'l', inStock: false },
  ],
}

const dropdownGroup: ProductVariantGroup = {
  id: 'material',
  name: 'Material',
  type: 'dropdown',
  options: [
    { id: 'cotton', label: 'Organic Cotton', value: 'cotton' },
    { id: 'linen', label: 'European Linen', value: 'linen' },
  ],
}

describe('VariantSelection', () => {
  it('renders a region with the variants group label', () => {
    render(<VariantSelection groups={[colorGroup, sizeGroup]} />)
    expect(screen.getByRole('group', { name: /product variants/i })).toBeInTheDocument()
  })

  it('renders color swatches as a radio group', () => {
    render(<VariantSelection groups={[colorGroup]} />)
    expect(screen.getByRole('radiogroup', { name: /color/i })).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
  })

  it('marks the first color as selected by default', () => {
    render(<VariantSelection groups={[colorGroup]} />)
    const radios = screen.getAllByRole('radio')
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
  })

  it('selects a color when a swatch is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<VariantSelection groups={[colorGroup]} onChange={onChange} />)
    await user.click(screen.getByRole('radio', { name: /bone/i }))
    expect(onChange).toHaveBeenCalledWith([{ groupId: 'color', optionId: 'c2' }])
  })

  it('disables out-of-stock color when showOutOfStockOptions is false', () => {
    render(
      <VariantSelection
        groups={[colorGroup]}
        showOutOfStockOptions={false}
      />,
    )
    const oosRadio = screen.getByRole('radio', { name: /olive/i })
    expect(oosRadio).toBeDisabled()
  })

  it('renders size buttons as a radio group with size variants', () => {
    render(<VariantSelection groups={[sizeGroup]} />)
    expect(screen.getByRole('radiogroup', { name: /size/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^xs$/i })).toBeInTheDocument()
  })

  it('shows low stock indicator dot for low stock size variants', () => {
    const { container } = render(<VariantSelection groups={[sizeGroup]} />)
    expect(container.querySelector('[aria-label="M (low stock)"]')).toBeInTheDocument()
  })

  it('marks out-of-stock sizes as line-through and OOS styled by default', () => {
    render(<VariantSelection groups={[sizeGroup]} />)
    const l = screen.getByRole('radio', { name: /l \(out of stock\)/i })
    expect(l.className).toMatch(/line-through/)
  })

  it('disables OOS size when showOutOfStockOptions is false', () => {
    render(<VariantSelection groups={[sizeGroup]} showOutOfStockOptions={false} />)
    const l = screen.getByRole('radio', { name: /l \(out of stock\)/i })
    expect(l).toBeDisabled()
  })

  it('renders a select element for dropdown-type variant groups', () => {
    render(<VariantSelection groups={[dropdownGroup]} />)
    expect(screen.getByRole('combobox', { name: /material/i })).toBeInTheDocument()
  })

  it('fires onChange when a dropdown option is selected', () => {
    const onChange = vi.fn()
    render(<VariantSelection groups={[dropdownGroup]} onChange={onChange} />)
    const select = screen.getByRole('combobox', { name: /material/i })
    fireEvent.change(select, { target: { value: 'linen' } })
    expect(onChange).toHaveBeenCalled()
  })

  it('renders group display name and current label as the legend', () => {
    render(<VariantSelection groups={[sizeGroup]} />)
    expect(screen.getByText((_, el) => el?.tagName === 'LEGEND' && /Size/i.test(el.textContent ?? ''))).toBeInTheDocument()
  })

  it('shows an "out of stock" message when the selected option is out of stock', async () => {
    const user = userEvent.setup()
    render(<VariantSelection groups={[sizeGroup]} />)
    await user.click(screen.getByRole('radio', { name: /l \(out of stock\)/i }))
    expect(screen.getByText(/out of stock — sign up to be notified/i)).toBeInTheDocument()
  })

  it('shows the availableCount for the selected option', () => {
    render(<VariantSelection groups={[sizeGroup]} />)
    expect(screen.getByText(/5 in stock/i)).toBeInTheDocument()
  })

  it('uses controlled selected prop when provided', async () => {
    const onChange = vi.fn()
    render(
      <VariantSelection
        groups={[colorGroup]}
        selected={[{ groupId: 'color', optionId: 'c2' }]}
        onChange={onChange}
      />,
    )
    const radios = screen.getAllByRole('radio')
    expect(radios[1]).toHaveAttribute('aria-checked', 'true')
  })

  it('uses group.selectedId as the default selection when no controlled prop is given', () => {
    render(
      <VariantSelection
        groups={[
          { ...colorGroup, selectedId: 'c3' },
        ]}
      />,
    )
    const radios = screen.getAllByRole('radio')
    expect(radios[2]).toHaveAttribute('aria-checked', 'true')
  })

  it('renders a custom option label via renderOptionLabel', () => {
    render(
      <VariantSelection
        groups={[sizeGroup]}
        renderOptionLabel={(_g, o) => <span data-testid="custom-label">{o.label} ✦</span>}
      />,
    )
    expect(screen.getAllByTestId('custom-label').length).toBeGreaterThan(0)
  })

  it('returns a "Variants selected" announcement in the sr-only live region after selection', async () => {
    const user = userEvent.setup()
    render(<VariantSelection groups={[colorGroup, sizeGroup]} />)
    await user.click(screen.getByRole('radio', { name: /bone/i }))
    expect(screen.getByTestId('variant-live').textContent).toMatch(/variants selected/i)
  })

  it('renders a legend for dropdown variant groups', () => {
    render(
      <VariantSelection
        groups={[
          {
            id: 'material2',
            name: 'Material',
            type: 'dropdown',
            options: [
              { id: 'a', label: 'A', value: 'a' },
              { id: 'b', label: 'B', value: 'b' },
            ],
          },
        ]}
      />,
    )
    expect(screen.getByText((_, el) => el?.tagName === 'LEGEND' && /Material/i.test(el.textContent ?? ''))).toBeInTheDocument()
  })

  it('uses dense prop to render smaller size buttons', () => {
    const { container } = render(<VariantSelection groups={[sizeGroup]} dense />)
    expect(container.querySelector('.h-9')).toBeInTheDocument()
  })
})

describe('QuantityStepper', () => {
  it('renders with default value and role group', () => {
    render(<QuantityStepper value={2} />)
    expect(screen.getByRole('group', { name: /quantity/i })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton')).toHaveValue(2)
  })

  it('increments on + click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper value={2} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('decrements on - click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper value={2} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /decrease quantity/i }))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('clamps to min on decrement past min', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper value={1} min={1} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /decrease quantity/i }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('clamps to max on increment past max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper value={99} max={99} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('updates via input typing', () => {
    const onChange = vi.fn()
    render(<QuantityStepper value={1} onChange={onChange} />)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '5' } })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('respects a custom label', () => {
    render(<QuantityStepper value={1} label="Seats" />)
    expect(screen.getByRole('group', { name: /seats/i })).toBeInTheDocument()
  })

  it('disables all controls when disabled is true', () => {
    render(<QuantityStepper value={1} disabled />)
    expect(screen.getByRole('button', { name: /increase quantity/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /decrease quantity/i })).toBeDisabled()
    expect(screen.getByRole('spinbutton')).toBeDisabled()
  })

  it('renders sm and lg size variants', () => {
    const { rerender, container } = render(<QuantityStepper value={1} size="sm" />)
    expect(container.querySelector('.h-9')).toBeInTheDocument()
    rerender(<QuantityStepper value={1} size="lg" />)
    expect(container.querySelector('.h-14')).toBeInTheDocument()
  })
})

describe('findOption', () => {
  it('returns the option for a given group and option id', () => {
    const opt = findOption([colorGroup, sizeGroup], 'size', 'm')
    expect(opt?.label).toBe('M')
  })

  it('returns undefined when not found', () => {
    expect(findOption([colorGroup, sizeGroup], 'size', 'nope')).toBeUndefined()
    expect(findOption([colorGroup, sizeGroup], 'nope', 'm')).toBeUndefined()
  })
})

describe('isVariantAvailable', () => {
  it('returns true when at least one matched option is in stock', () => {
    const result = isVariantAvailable(
      [{ groupId: 'size', optionId: 's' }],
      sizeGroup.options,
    )
    expect(result).toBe(true)
  })

  it('returns false when no matched option is in stock', () => {
    const result = isVariantAvailable(
      [{ groupId: 'size', optionId: 'l' }],
      sizeGroup.options,
    )
    expect(result).toBe(false)
  })
})
