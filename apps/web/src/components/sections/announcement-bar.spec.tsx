import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AnnouncementBar, type AnnouncementBarMessage } from './announcement-bar'

const messages: AnnouncementBarMessage[] = [
  { id: 'm1', text: 'Free shipping over $100', href: '/shipping' },
  { id: 'm2', text: 'New arrivals this week' },
  { id: 'm3', text: 'Members get 10% off', tone: 'success' },
]

describe('AnnouncementBar', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders the first message', () => {
    render(<AnnouncementBar messages={messages} />)
    expect(screen.getByText('Free shipping over $100')).toBeInTheDocument()
  })

  it('renders link when href is provided', () => {
    render(<AnnouncementBar messages={messages} />)
    const link = screen.getByText('Free shipping over $100').closest('a')
    expect(link).toHaveAttribute('href', '/shipping')
  })

  it('rotates to next message on next button click', async () => {
    const user = userEvent.setup()
    render(<AnnouncementBar messages={messages} />)
    await user.click(screen.getByLabelText('Next announcement'))
    expect(screen.getByText('New arrivals this week')).toBeInTheDocument()
  })

  it('rotates to previous message on previous button click', async () => {
    const user = userEvent.setup()
    render(<AnnouncementBar messages={messages} />)
    await user.click(screen.getByLabelText('Previous announcement'))
    expect(screen.getByText('Members get 10% off')).toBeInTheDocument()
  })

  it('auto-rotates when autoRotateMs is provided', () => {
    vi.useFakeTimers()
    try {
      render(<AnnouncementBar messages={messages} autoRotateMs={1000} />)
      act(() => {
        vi.advanceTimersByTime(0)
      })
      expect(screen.getByText('Free shipping over $100')).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      expect(screen.getByText('New arrivals this week')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('dismisses the bar when dismiss is clicked', async () => {
    const user = userEvent.setup()
    render(<AnnouncementBar messages={messages} />)
    await user.click(screen.getByLabelText('Dismiss announcement'))
    expect(screen.queryByTestId('announcement-bar')).not.toBeInTheDocument()
  })

  it('persists dismissal in localStorage', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<AnnouncementBar messages={messages} dismissKey="test-key" />)
    await user.click(screen.getByLabelText('Dismiss announcement'))
    unmount()
    expect(window.localStorage.getItem('test-key')).toBe('1')
  })

  it('hides bar when previously dismissed', () => {
    window.localStorage.setItem('test-key', '1')
    render(<AnnouncementBar messages={messages} dismissKey="test-key" />)
    expect(screen.queryByTestId('announcement-bar')).not.toBeInTheDocument()
  })

  it('does not show dismiss button when dismissible is false', () => {
    render(<AnnouncementBar messages={messages} dismissible={false} />)
    expect(screen.queryByLabelText('Dismiss announcement')).not.toBeInTheDocument()
  })

  it('calls onDismiss callback with message id', async () => {
    const onDismiss = vi.fn()
    const user = userEvent.setup()
    render(<AnnouncementBar messages={messages} onDismiss={onDismiss} />)
    await user.click(screen.getByLabelText('Dismiss announcement'))
    expect(onDismiss).toHaveBeenCalledWith('m1')
  })

  it('renders CTA link when provided', () => {
    render(<AnnouncementBar messages={messages} cta={{ label: 'Shop now', href: '/shop' }} />)
    const cta = screen.getByText('Shop now')
    expect(cta.closest('a')).toHaveAttribute('href', '/shop')
  })

  it('renders nothing when messages array is empty', () => {
    const { container } = render(<AnnouncementBar messages={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('shows counter when multiple messages', () => {
    render(<AnnouncementBar messages={messages} />)
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
  })

  it('applies tone styles for success messages', () => {
    render(<AnnouncementBar messages={[{ id: 'm1', text: 'On sale', tone: 'success' }]} />)
    expect(screen.getByTestId('announcement-bar').className).toMatch(/bg-sage-700/)
  })

  it('applies tone styles for warning messages', () => {
    render(<AnnouncementBar messages={[{ id: 'm1', text: 'Low stock', tone: 'warning' }]} />)
    expect(screen.getByTestId('announcement-bar').className).toMatch(/bg-ember-600/)
  })

  it('has role="status" and aria-live="polite"', () => {
    render(<AnnouncementBar messages={messages} />)
    const bar = screen.getByRole('status')
    expect(bar).toHaveAttribute('aria-live', 'polite')
  })
})
