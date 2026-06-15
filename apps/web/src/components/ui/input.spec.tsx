import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input, Textarea } from './input'

describe('Input', () => {
  it('renders with placeholder', () => {
    render(<Input placeholder="Email" />)
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument()
  })

  it('handles change events', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Input onChange={onChange} />)
    await user.type(screen.getByRole('textbox'), 'a')
    expect(onChange).toHaveBeenCalled()
  })

  it('uses controlled value', () => {
    render(<Input value="hello" onChange={() => {}} />)
    expect(screen.getByRole('textbox')).toHaveValue('hello')
  })

  it('uses defaultValue when uncontrolled', () => {
    render(<Input defaultValue="world" />)
    expect(screen.getByRole('textbox')).toHaveValue('world')
  })

  it('renders label when label prop is provided', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('shows required asterisk when required', () => {
    render(<Input label="Email" required />)
    expect(screen.getByText('*')).toBeInTheDocument()
  })

  it('associates label with input via htmlFor', () => {
    render(<Input id="email" label="Email" />)
    const input = screen.getByRole('textbox')
    const label = screen.getByText('Email').closest('label')
    expect(label).toHaveAttribute('for', 'email')
    expect(input).toHaveAttribute('id', 'email')
  })

  it('renders hint text', () => {
    render(<Input hint="We will not spam" />)
    expect(screen.getByText('We will not spam')).toBeInTheDocument()
  })

  it('renders error text and sets aria-invalid', () => {
    render(<Input error="Invalid email" />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email')
  })

  it('links hint to input via aria-describedby', () => {
    render(<Input id="email" label="Email" hint="Hint" />)
    const input = screen.getByRole('textbox')
    const describedBy = input.getAttribute('aria-describedby') ?? ''
    expect(describedBy).toMatch(/email-hint/)
  })

  it('links error to input via aria-describedby when error is set', () => {
    render(<Input id="email" label="Email" error="Bad" />)
    const input = screen.getByRole('textbox')
    const describedBy = input.getAttribute('aria-describedby') ?? ''
    expect(describedBy).toMatch(/email-error/)
  })

  it('hint is not shown when error is set', () => {
    render(<Input id="email" hint="Hint" error="Bad" />)
    expect(screen.queryByText('Hint')).not.toBeInTheDocument()
  })

  it('aria-required is set when required', () => {
    render(<Input required label="Email" />)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-required', 'true')
  })

  it('is disabled when disabled prop is true', () => {
    render(<Input disabled label="Email" />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('renders leading icon when leadingIcon is provided', () => {
    render(<Input leadingIcon={<span data-testid="leading">★</span>} />)
    expect(screen.getByTestId('leading')).toBeInTheDocument()
  })

  it('renders trailing icon when trailingIcon is provided', () => {
    render(<Input trailingIcon={<span data-testid="trailing">★</span>} />)
    expect(screen.getByTestId('trailing')).toBeInTheDocument()
  })

  it('shows clear button when clearable and value is set', async () => {
    const user = userEvent.setup()
    render(<Input clearable defaultValue="x" />)
    const clearBtn = screen.getByRole('button', { name: /clear input/i })
    expect(clearBtn).toBeInTheDocument()
    await user.click(clearBtn)
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('does not show clear button when value is empty', () => {
    render(<Input clearable />)
    expect(screen.queryByRole('button', { name: /clear input/i })).not.toBeInTheDocument()
  })

  it('calls onClear when provided and clear button is clicked', async () => {
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(<Input clearable onClear={onClear} defaultValue="x" />)
    await user.click(screen.getByRole('button', { name: /clear input/i }))
    expect(onClear).toHaveBeenCalled()
  })

  it('toggles password visibility when showPasswordToggle and type=password', async () => {
    const user = userEvent.setup()
    render(<Input type="password" defaultValue="abc" showPasswordToggle />)
    const input = screen.getByDisplayValue('abc')
    expect(input).toHaveAttribute('type', 'password')
    const toggleBtn = screen.getByRole('button', { name: /show password/i })
    await user.click(toggleBtn)
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: /hide password/i })).toBeInTheDocument()
  })

  it('applies tone=error classes when error is set', () => {
    render(<Input error="bad" data-testid="input" />)
    const input = screen.getByTestId('input')
    expect(input.className).toMatch(/border-ember-600/)
  })

  it('respects size prop (sm)', () => {
    render(<Input size="sm" data-testid="input" />)
    expect(screen.getByTestId('input').className).toMatch(/h-9/)
  })

  it('respects size prop (lg)', () => {
    render(<Input size="lg" data-testid="input" />)
    expect(screen.getByTestId('input').className).toMatch(/h-12/)
  })

  it('forwards ref', () => {
    const ref = vi.fn()
    render(<Input ref={ref} />)
    expect(ref).toHaveBeenCalled()
    expect(ref.mock.calls[0]?.[0]).toBeInstanceOf(HTMLInputElement)
  })

  it('merges custom className', () => {
    render(<Input className="custom" data-testid="input" />)
    expect(screen.getByTestId('input').className).toMatch(/custom/)
  })

  it('forwards native input attributes', () => {
    render(<Input data-testid="input" autoComplete="email" inputMode="email" />)
    const input = screen.getByTestId('input')
    expect(input).toHaveAttribute('autocomplete', 'email')
    expect(input).toHaveAttribute('inputmode', 'email')
  })
})

describe('Textarea', () => {
  it('renders a textarea element', () => {
    render(<Textarea aria-label="Note" />)
    expect(screen.getByLabelText('Note').tagName).toBe('TEXTAREA')
  })

  it('renders label and hints identically to Input', () => {
    render(<Textarea label="Bio" hint="Tell us" />)
    expect(screen.getByLabelText('Bio')).toBeInTheDocument()
    expect(screen.getByText('Tell us')).toBeInTheDocument()
  })

  it('renders error identically to Input', () => {
    render(<Textarea error="Required" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })

  it('forwards ref', () => {
    const ref = vi.fn()
    render(<Textarea ref={ref} aria-label="Note" />)
    expect(ref).toHaveBeenCalled()
    expect(ref.mock.calls[0]?.[0]).toBeInstanceOf(HTMLTextAreaElement)
  })

  it('handles change events', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Textarea aria-label="Note" onChange={onChange} />)
    await user.type(screen.getByLabelText('Note'), 'hi')
    expect(onChange).toHaveBeenCalled()
  })
})
