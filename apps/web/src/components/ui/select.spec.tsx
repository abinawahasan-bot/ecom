import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Select, type SelectOption } from './select'

const options: SelectOption[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', disabled: true },
]

describe('Select', () => {
  it('renders a trigger button with placeholder', () => {
    render(<Select options={options} placeholder="Choose…" />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Choose…')
  })

  it('renders the selected value', () => {
    render(<Select options={options} value="b" onValueChange={() => {}} />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Beta')
  })

  it('is disabled when disabled prop is true', () => {
    render(<Select options={options} disabled />)
    expect(screen.getByRole('combobox')).toBeDisabled()
  })

  it('shows loading spinner when loading is true', () => {
    const { container } = render(<Select options={options} loading />)
    expect(container.querySelector('svg.animate-spin')).toBeInTheDocument()
  })

  it('shows clear button when clearable and value is set', async () => {
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(
      <Select options={options} value="a" clearable onClear={onClear} onValueChange={() => {}} />,
    )
    const clearBtn = screen.getByRole('button', { name: /clear selection/i })
    expect(clearBtn).toBeInTheDocument()
    await user.click(clearBtn)
    expect(onClear).toHaveBeenCalled()
  })

  it('does not show clear button when value is empty', () => {
    render(<Select options={options} clearable />)
    expect(screen.queryByRole('button', { name: /clear selection/i })).not.toBeInTheDocument()
  })

  it('renders label when provided', () => {
    render(<Select options={options} label="Country" id="country" />)
    const label = screen.getByText('Country').closest('label')
    expect(label).toHaveAttribute('for', 'country')
  })

  it('shows required asterisk', () => {
    render(<Select options={options} label="Country" required />)
    expect(screen.getByText('*')).toBeInTheDocument()
  })

  it('renders error message and aria-invalid', () => {
    render(<Select options={options} id="country" error="Required" />)
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })

  it('renders hint text', () => {
    render(<Select options={options} id="country" hint="Pick one" />)
    expect(screen.getByText('Pick one')).toBeInTheDocument()
  })

  it('links hint and error to combobox via aria-describedby', () => {
    render(<Select options={options} id="country" hint="Hint" />)
    const combobox = screen.getByRole('combobox')
    const describedBy = combobox.getAttribute('aria-describedby') ?? ''
    expect(describedBy).toMatch(/country-hint/)
  })

  it('does not show hint when error is set', () => {
    render(<Select options={options} id="country" hint="Hint" error="Bad" />)
    expect(screen.queryByText('Hint')).not.toBeInTheDocument()
    expect(screen.getByText('Bad')).toBeInTheDocument()
  })

  it('aria-required is set when required', () => {
    render(<Select options={options} label="Country" required />)
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-required', 'true')
  })

  it('renders options when opened (controlled)', () => {
    render(
      <Select
        options={options}
        open
        onValueChange={() => {}}
        onOpenChange={() => {}}
      />,
    )
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
    expect(screen.getByText('Gamma')).toBeInTheDocument()
  })

  it('respects disabled options', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Select
        options={options}
        open
        onValueChange={onValueChange}
        onOpenChange={() => {}}
      />,
    )
    const listbox = screen.getByRole('listbox')
    await user.click(within(listbox).getByText('Gamma'))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('selects an option', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Select
        options={options}
        open
        onValueChange={onValueChange}
        onOpenChange={() => {}}
      />,
    )
    const listbox = screen.getByRole('listbox')
    await user.click(within(listbox).getByText('Alpha'))
    expect(onValueChange).toHaveBeenCalledWith('a')
  })

  it('renders groups with labels when opened', () => {
    const groups = [
      {
        label: 'Letters',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
      },
      {
        label: 'Numbers',
        options: [{ value: '1', label: '1' }],
      },
    ]
    render(<Select groups={groups} open onValueChange={() => {}} onOpenChange={() => {}} />)
    expect(screen.getByText('Letters')).toBeInTheDocument()
    expect(screen.getByText('Numbers')).toBeInTheDocument()
  })

  it('renders empty message when no options', () => {
    render(
      <Select
        open
        emptyMessage="No results"
        onValueChange={() => {}}
        onOpenChange={() => {}}
      />,
    )
    expect(screen.getByText('No results')).toBeInTheDocument()
  })

  it('filters options when searchable is true', async () => {
    render(
      <Select
        options={options}
        searchable
        open
        onValueChange={() => {}}
        onOpenChange={() => {}}
      />,
    )
    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getByText('Alpha')).toBeInTheDocument()
    const searchInput = screen.getByLabelText('Filter options') as HTMLInputElement
    fireEvent.change(searchInput, { target: { value: 'bet' } })
    expect(within(listbox).queryByText('Alpha')).not.toBeInTheDocument()
    expect(within(listbox).getByText('Beta')).toBeInTheDocument()
  })

  it('shows empty message when search yields no results', async () => {
    const user = userEvent.setup()
    render(
      <Select
        options={options}
        searchable
        open
        onValueChange={() => {}}
        onOpenChange={() => {}}
      />,
    )
    const searchInput = screen.getByLabelText('Filter options')
    await user.type(searchInput, 'zzzz')
    expect(screen.getByText(/no results/i)).toBeInTheDocument()
  })

  it('forwards ref to the combobox element', () => {
    const ref = vi.fn()
    render(<Select options={options} ref={ref} onValueChange={() => {}} />)
    expect(ref).toHaveBeenCalled()
    const calledWith = ref.mock.calls[0]?.[0] as HTMLElement | null
    expect(calledWith).not.toBeNull()
  })
})
