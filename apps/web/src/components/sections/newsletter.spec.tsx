import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Newsletter } from './newsletter'

describe('Newsletter', () => {
  it('renders the title', () => {
    render(<Newsletter />)
    expect(screen.getByRole('heading', { level: 2, name: /Quiet emails/ })).toBeInTheDocument()
  })

  it('renders the default description', () => {
    render(<Newsletter />)
    expect(screen.getByText(/New collections, restocks/)).toBeInTheDocument()
  })

  it('renders eyebrow', () => {
    render(<Newsletter eyebrow="Stay close" />)
    expect(screen.getByText('Stay close')).toBeInTheDocument()
  })

  it('renders perks as a list', () => {
    render(<Newsletter perks={['New arrivals', 'Restocks']} />)
    expect(screen.getByText('New arrivals')).toBeInTheDocument()
    expect(screen.getByText('Restocks')).toBeInTheDocument()
  })

  it('hides perks when array is empty', () => {
    render(<Newsletter perks={[]} />)
    expect(screen.queryByTestId('newsletter-perks')).not.toBeInTheDocument()
  })

  it('renders email input with placeholder', () => {
    render(<Newsletter placeholder="Enter your email" />)
    const input = screen.getByLabelText('Email address')
    expect(input).toBeInTheDocument()
    expect((input as HTMLInputElement).placeholder).toBe('Enter your email')
  })

  it('renders the submit button with label', () => {
    render(<Newsletter ctaLabel="Sign me up" />)
    expect(screen.getByRole('button', { name: 'Sign me up' })).toBeInTheDocument()
  })

  it('uses actionHref when onSubmit is not provided', () => {
    render(<Newsletter actionHref="/api/subscribe" />)
    const form = screen.getByTestId('newsletter-form')
    expect(form).toHaveAttribute('action', '/api/subscribe')
  })

  it('does not use actionHref when onSubmit is provided', () => {
    const onSubmit = vi.fn()
    render(<Newsletter actionHref="/api/subscribe" onSubmit={onSubmit} />)
    const form = screen.getByTestId('newsletter-form')
    expect(form).not.toHaveAttribute('action')
  })

  it('calls onSubmit with the entered email', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<Newsletter onSubmit={onSubmit} />)
    const input = screen.getByLabelText('Email address')
    fireEvent.change(input, { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('iris@example.com'))
  })

  it('shows success message after successful submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<Newsletter onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => expect(screen.getByText(/check your inbox/i)).toBeInTheDocument())
  })

  it('shows error message on rejected submit', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('fail'))
    render(<Newsletter onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => expect(screen.getByText(/try again/i)).toBeInTheDocument())
  })

  it('shows error when email is invalid', () => {
    const onSubmit = vi.fn()
    render(<Newsletter onSubmit={onSubmit} />)
    const input = screen.getByLabelText('Email address') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'not-an-email' } })
    const form = screen.getByTestId('newsletter-form')
    fireEvent.submit(form)
    expect(screen.getByText(/try again/i)).toBeInTheDocument()
  })

  it('disables input and button while submitting', async () => {
    let resolveSubmit: () => void = () => {}
    const onSubmit = vi.fn().mockImplementation(
      () => new Promise<void>(resolve => {
        resolveSubmit = resolve
      }),
    )
    render(<Newsletter onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => {
      expect(screen.getByTestId('newsletter-input')).toBeDisabled()
    })
    resolveSubmit()
  })

  it('applies theme=dark classes', () => {
    render(<Newsletter theme="dark" />)
    expect(screen.getByTestId('newsletter-section').className).toMatch(/bg-ink-900/)
  })

  it('applies layout=stacked grid direction', () => {
    render(<Newsletter layout="stacked" />)
    const form = screen.getByTestId('newsletter-form')
    expect(form.className).toMatch(/flex-col/)
  })

  it('applies layout=inline flex direction', () => {
    render(<Newsletter layout="inline" />)
    const form = screen.getByTestId('newsletter-form')
    expect(form.className).toMatch(/sm:flex-row/)
  })

  it('uses custom success and error messages', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(
      <Newsletter
        onSubmit={onSubmit}
        successMessage="You're in."
        errorMessage="Try again later."
      />,
    )
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => expect(screen.getByText("You're in.")).toBeInTheDocument())
  })

  it('uses id for the section heading', () => {
    render(<Newsletter id="news" />)
    const section = document.getElementById('news')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('news-title')
  })

  it('clears status on input change', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<Newsletter onSubmit={onSubmit} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'iris@example.com' } })
    fireEvent.click(screen.getByTestId('newsletter-submit'))
    await waitFor(() => expect(screen.getByText(/check your inbox/i)).toBeInTheDocument())
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'h' } })
    expect(screen.queryByText(/check your inbox/i)).not.toBeInTheDocument()
  })
})
