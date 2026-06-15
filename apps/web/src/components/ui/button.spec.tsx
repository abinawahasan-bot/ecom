import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './button'

describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument()
  })

  it('applies default variant and size classes', () => {
    render(<Button>Default</Button>)
    const btn = screen.getByRole('button', { name: 'Default' })
    expect(btn.className).toMatch(/bg-ink-900/)
    expect(btn.className).toMatch(/h-11/)
  })

  it('applies primary variant', () => {
    render(<Button variant="primary">Primary</Button>)
    expect(screen.getByRole('button').className).toMatch(/bg-ink-900/)
  })

  it('applies secondary variant', () => {
    render(<Button variant="secondary">Secondary</Button>)
    expect(screen.getByRole('button').className).toMatch(/bg-paper-100/)
  })

  it('applies outline variant', () => {
    render(<Button variant="outline">Outline</Button>)
    expect(screen.getByRole('button').className).toMatch(/border/)
  })

  it('applies ghost variant', () => {
    render(<Button variant="ghost">Ghost</Button>)
    expect(screen.getByRole('button').className).toMatch(/bg-transparent/)
  })

  it('applies danger variant', () => {
    render(<Button variant="danger">Danger</Button>)
    expect(screen.getByRole('button').className).toMatch(/bg-ember-600/)
  })

  it('applies link variant', () => {
    render(<Button variant="link">Link</Button>)
    expect(screen.getByRole('button').className).toMatch(/underline-offset/)
  })

  it('respects size prop (sm)', () => {
    render(<Button size="sm">Small</Button>)
    expect(screen.getByRole('button').className).toMatch(/h-9/)
  })

  it('respects size prop (lg)', () => {
    render(<Button size="lg">Large</Button>)
    expect(screen.getByRole('button').className).toMatch(/h-12/)
  })

  it('respects size prop (xl)', () => {
    render(<Button size="xl">X-Large</Button>)
    expect(screen.getByRole('button').className).toMatch(/h-14/)
  })

  it('respects size prop (icon)', () => {
    render(<Button size="icon" aria-label="Settings">★</Button>)
    expect(screen.getByRole('button').className).toMatch(/h-10.*w-10/)
  })

  it('applies full width', () => {
    render(<Button fullWidth>Full</Button>)
    expect(screen.getByRole('button').className).toMatch(/w-full/)
  })

  it('handles click events', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button onClick={onClick}>Click</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call onClick when disabled', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button disabled onClick={onClick}>Click</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('does not call onClick when isLoading', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button isLoading onClick={onClick}>Click</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('renders loading state with aria-busy and spinner', () => {
    render(<Button isLoading>Submit</Button>)
    const btn = screen.getByRole('button')
    expect(btn).toHaveAttribute('aria-busy', 'true')
    expect(btn).toBeDisabled()
    expect(btn.querySelector('svg')).toBeInTheDocument()
  })

  it('renders loadingText when isLoading and loadingText are set', () => {
    render(<Button isLoading loadingText="Saving…">Submit</Button>)
    expect(screen.getByText('Saving…')).toBeInTheDocument()
  })

  it('renders leftIcon and rightIcon', () => {
    render(
      <Button
        leftIcon={<span data-testid="left">L</span>}
        rightIcon={<span data-testid="right">R</span>}
      >
        Go
      </Button>,
    )
    expect(screen.getByTestId('left')).toBeInTheDocument()
    expect(screen.getByTestId('right')).toBeInTheDocument()
  })

  it('forwards ref', () => {
    const ref = vi.fn()
    render(<Button ref={ref}>Ref</Button>)
    expect(ref).toHaveBeenCalled()
    expect(ref.mock.calls[0]?.[0]).toBeInstanceOf(HTMLButtonElement)
  })

  it('accepts type prop', () => {
    render(<Button type="submit">Submit</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit')
  })

  it('merges custom className', () => {
    render(<Button className="custom-class">Custom</Button>)
    expect(screen.getByRole('button').className).toMatch(/custom-class/)
  })

  it('supports aria-label for icon-only buttons', () => {
    render(<Button size="icon" aria-label="Close">X</Button>)
    expect(screen.getByLabelText('Close')).toBeInTheDocument()
  })
})
