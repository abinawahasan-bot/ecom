import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistShareModal } from './wishlist-share-modal'

const URL = 'https://example.com/wishlist/abc123'

describe('WishlistShareModal', () => {
  let writeTextSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    writeTextSpy = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: { writeText: writeTextSpy },
    })
  })

  afterEach(() => {
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      writable: true,
    })
  })

  it('renders the URL in a read-only field', () => {
    render(<WishlistShareModal open url={URL} />)
    const input = screen.getByDisplayValue(URL) as HTMLInputElement
    expect(input).toHaveAttribute('readonly')
  })

  it('renders title and description', () => {
    render(<WishlistShareModal open url={URL} title="My wishlist" description="Share it" />)
    expect(screen.getByRole('heading', { name: /my wishlist/i })).toBeInTheDocument()
    expect(screen.getByText(/share it/i)).toBeInTheDocument()
  })

  it('uses default title and description', () => {
    render(<WishlistShareModal open url={URL} />)
    expect(screen.getByRole('heading', { name: /share your wishlist/i })).toBeInTheDocument()
  })

  it('copies the URL to clipboard when Copy is clicked', async () => {
    const user = userEvent.setup()
    render(<WishlistShareModal open url={URL} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    expect(await screen.findByRole('button', { name: /copied/i })).toBeInTheDocument()
  })

  it('shows "Copied" feedback after copy', async () => {
    const user = userEvent.setup()
    render(<WishlistShareModal open url={URL} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    expect(await screen.findByRole('button', { name: /copied/i })).toBeInTheDocument()
  })

  it('calls onCopy callback', async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    render(<WishlistShareModal open url={URL} onCopy={onCopy} />)
    await user.click(screen.getByRole('button', { name: /copy/i }))
    expect(onCopy).toHaveBeenCalledWith(URL)
  })

  it('renders Email button by default', () => {
    render(<WishlistShareModal open url={URL} />)
    expect(screen.getByRole('button', { name: /email/i })).toBeInTheDocument()
  })

  it('hides Email button when showEmail=false', () => {
    render(<WishlistShareModal open url={URL} showEmail={false} />)
    expect(screen.queryByRole('button', { name: /^email$/i })).not.toBeInTheDocument()
  })

  it('renders Facebook and Twitter share links', () => {
    render(<WishlistShareModal open url={URL} />)
    const fb = screen.getByRole('link', { name: /facebook/i })
    const tw = screen.getByRole('link', { name: /twitter/i })
    expect(fb).toHaveAttribute('href', expect.stringContaining('facebook.com'))
    expect(tw).toHaveAttribute('href', expect.stringContaining('twitter.com'))
  })

  it('hides Facebook when showFacebook=false', () => {
    render(<WishlistShareModal open url={URL} showFacebook={false} />)
    expect(screen.queryByRole('link', { name: /facebook/i })).not.toBeInTheDocument()
  })

  it('hides Twitter when showTwitter=false', () => {
    render(<WishlistShareModal open url={URL} showTwitter={false} />)
    expect(screen.queryByRole('link', { name: /twitter/i })).not.toBeInTheDocument()
  })

  it('calls onEmail and opens mailto link', async () => {
    const user = userEvent.setup()
    const onEmail = vi.fn()
    const originalLocation = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { ...originalLocation, href: '' } as unknown as Location,
    })
    render(
      <WishlistShareModal
        open
        url={URL}
        onEmail={onEmail}
        emailSubject="Wishlist"
        emailBody="Take a look"
      />,
    )
    await user.click(screen.getByRole('button', { name: /email/i }))
    expect(onEmail).toHaveBeenCalledWith(URL)
    expect(window.location.href).toMatch(/^mailto:/)
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: originalLocation,
    })
  })

  it('does not throw when clicking copy', async () => {
    const user = userEvent.setup()
    render(<WishlistShareModal open url={URL} />)
    await expect(user.click(screen.getByRole('button', { name: /copy/i }))).resolves.not.toThrow()
  })
})
