import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReviewCard } from './review-card'

const baseProps = {
  id: 'r1',
  author: { name: 'Iris Hall', avatarUrl: '/a.jpg', verifiedBuyer: true },
  rating: 4.5,
  title: 'Loved it',
  body: 'The vase feels weighty and the glaze is gorgeous.',
  createdAt: '2025-09-12T10:00:00Z',
  helpfulCount: 12,
}

describe('ReviewCard', () => {
  it('renders author name and avatar', () => {
    render(<ReviewCard {...baseProps} />)
    expect(screen.getByText('Iris Hall')).toBeInTheDocument()
    expect(screen.getByAltText('')).toHaveAttribute('src', '/a.jpg')
  })

  it('shows verified badge when author.verifiedBuyer is true', () => {
    render(<ReviewCard {...baseProps} author={{ name: 'Iris', verifiedBuyer: true }} />)
    expect(screen.getByText('Verified')).toBeInTheDocument()
  })

  it('hides verified badge when author.verifiedBuyer is false', () => {
    render(<ReviewCard {...baseProps} author={{ name: 'Iris' }} />)
    expect(screen.queryByText('Verified')).not.toBeInTheDocument()
  })

  it('renders rating stars', () => {
    render(<ReviewCard {...baseProps} rating={4} />)
    const rating = screen.getByRole('group', { name: /rating/i })
    expect(rating).toBeInTheDocument()
  })

  it('renders title and body', () => {
    render(<ReviewCard {...baseProps} />)
    expect(screen.getByText('Loved it')).toBeInTheDocument()
    expect(screen.getByText(/The vase feels weighty/)).toBeInTheDocument()
  })

  it('formats date in human-readable form', () => {
    render(<ReviewCard {...baseProps} />)
    expect(screen.getByText(/2025/)).toBeInTheDocument()
  })

  it('renders attribute list when attributes are provided', () => {
    render(
      <ReviewCard
        {...baseProps}
        attributes={[
          { label: 'Quality', value: 'Excellent' },
          { label: 'Value', value: 'Great' },
        ]}
      />,
    )
    expect(screen.getByText('Quality')).toBeInTheDocument()
    expect(screen.getByText('Excellent')).toBeInTheDocument()
  })

  it('renders photo carousel with one photo', () => {
    render(
      <ReviewCard
        {...baseProps}
        photos={[{ src: '/r1.jpg', alt: 'Photo 1' }]}
      />,
    )
    expect(screen.getByAltText('Photo 1')).toBeInTheDocument()
  })

  it('cycles through photos when next/prev are clicked', async () => {
    const user = userEvent.setup()
    render(
      <ReviewCard
        {...baseProps}
        photos={[
          { src: '/r1.jpg', alt: 'Photo 1' },
          { src: '/r2.jpg', alt: 'Photo 2' },
        ]}
      />,
    )
    expect(document.body.textContent ?? '').toMatch(/1\s*\/\s*2/)
    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(document.body.textContent ?? '').toMatch(/2\s*\/\s*2/)
    await user.click(screen.getByRole('button', { name: /previous/i }))
    expect(document.body.textContent ?? '').toMatch(/1\s*\/\s*2/)
  })

  it('renders seller reply when sellerReply is provided', () => {
    render(
      <ReviewCard
        {...baseProps}
        sellerReply={{
          author: 'MERIDIAN',
          createdAt: '2025-09-13T10:00:00Z',
          body: 'Thank you for your kind words.',
        }}
      />,
    )
    const header = screen.getByText(/MERIDIAN/)
    expect(header).toBeInTheDocument()
    expect(screen.getByText(/Thank you for your kind words/)).toBeInTheDocument()
  })

  it('calls onHelpful when helpful is clicked', async () => {
    const onHelpful = vi.fn()
    const user = userEvent.setup()
    render(<ReviewCard {...baseProps} onHelpful={onHelpful} />)
    await user.click(screen.getByRole('button', { name: /helpful/i }))
    expect(onHelpful).toHaveBeenCalled()
  })

  it('toggles helpful aria-pressed state', async () => {
    const user = userEvent.setup()
    render(<ReviewCard {...baseProps} onHelpful={() => {}} />)
    const btn = screen.getByRole('button', { name: /helpful/i })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    await user.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders helpful count', () => {
    render(<ReviewCard {...baseProps} helpfulCount={99} />)
    expect(screen.getByText('Helpful (99)')).toBeInTheDocument()
  })

  it('renders helpful count of 0', () => {
    render(<ReviewCard {...baseProps} helpfulCount={0} />)
    expect(screen.getByText('Helpful')).toBeInTheDocument()
  })

  it('renders report button when showActions is true and onReport is provided', () => {
    render(<ReviewCard {...baseProps} onReport={() => {}} showActions />)
    expect(screen.getByRole('button', { name: /report/i })).toBeInTheDocument()
  })

  it('hides report button when showActions is false', () => {
    render(<ReviewCard {...baseProps} onReport={() => {}} showActions={false} />)
    expect(screen.queryByRole('button', { name: /report/i })).not.toBeInTheDocument()
  })

  it('calls onReport when report is clicked', async () => {
    const onReport = vi.fn()
    const user = userEvent.setup()
    render(<ReviewCard {...baseProps} onReport={onReport} showActions />)
    await user.click(screen.getByRole('button', { name: /report/i }))
    expect(onReport).toHaveBeenCalled()
  })

  it('renders initials avatar when avatarUrl is missing', () => {
    render(<ReviewCard {...baseProps} author={{ name: 'Iris Hall' }} />)
    expect(screen.getByText('IH')).toBeInTheDocument()
  })
})
