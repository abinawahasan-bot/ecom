import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Footer, type FooterColumn } from './footer'

const columns: FooterColumn[] = [
  {
    title: 'Shop',
    links: [
      { label: 'All products', href: '/shop' },
      { label: 'New', href: '/shop/new' },
    ],
  },
  {
    title: 'Help',
    links: [{ label: 'Contact', href: '/help' }],
  },
]

describe('Footer', () => {
  it('renders logo and tagline', () => {
    render(<Footer logo={<span>MERIDIAN</span>} tagline="Quiet objects for considered living." />)
    expect(screen.getByText('MERIDIAN')).toBeInTheDocument()
    expect(screen.getByText('Quiet objects for considered living.')).toBeInTheDocument()
  })

  it('renders columns with links', () => {
    render(<Footer logo={<span>M</span>} columns={columns} />)
    expect(screen.getByText('Shop')).toBeInTheDocument()
    expect(screen.getByText('Help')).toBeInTheDocument()
    expect(screen.getByText('All products')).toBeInTheDocument()
    expect(screen.getByText('New')).toBeInTheDocument()
    expect(screen.getByText('Contact')).toBeInTheDocument()
  })

  it('renders external link icon for external links', () => {
    const cols: FooterColumn[] = [
      {
        title: 'Elsewhere',
        links: [{ label: 'Studio', href: 'https://studio.example', external: true }],
      },
    ]
    render(<Footer logo={<span>M</span>} columns={cols} />)
    const link = screen.getByText('Studio').closest('a')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('renders newsletter form with onSubmit callback', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <Footer
        logo={<span>M</span>}
        newsletter={{ placeholder: 'Email', cta: 'Join', onSubmit }}
      />,
    )
    await user.type(screen.getByRole('textbox', { name: /email/i }), 'a@b.com')
    await user.click(screen.getByRole('button', { name: 'Join' }))
    expect(onSubmit).toHaveBeenCalledWith('a@b.com')
  })

  it('renders newsletter form with actionHref when no onSubmit', () => {
    render(
      <Footer
        logo={<span>M</span>}
        newsletter={{ placeholder: 'Email', cta: 'Join', actionHref: '/api/subscribe' }}
      />,
    )
    const form = document.querySelector('form')
    expect(form).toHaveAttribute('action', '/api/subscribe')
  })

  it('renders social icons with labels', () => {
    render(
      <Footer
        logo={<span>M</span>}
        social={[
          { label: 'Instagram', href: 'https://instagram.com/x' },
          { label: 'Twitter', href: 'https://twitter.com/x' },
        ]}
      />,
    )
    const ig = screen.getByLabelText('Instagram')
    expect(ig).toHaveAttribute('href', 'https://instagram.com/x')
    const tw = screen.getByLabelText('Twitter')
    expect(tw).toHaveAttribute('href', 'https://twitter.com/x')
  })

  it('renders payment method chips', () => {
    render(
      <Footer
        logo={<span>M</span>}
        paymentMethods={['Visa', 'Mastercard', 'Apple Pay']}
      />,
    )
    expect(screen.getByText('Visa')).toBeInTheDocument()
    expect(screen.getByText('Mastercard')).toBeInTheDocument()
    expect(screen.getByText('Apple Pay')).toBeInTheDocument()
  })

  it('renders legal links', () => {
    render(
      <Footer
        logo={<span>M</span>}
        legal={[
          { label: 'Privacy', href: '/privacy' },
          { label: 'Terms', href: '/terms' },
        ]}
      />,
    )
    expect(screen.getByText('Privacy')).toBeInTheDocument()
    expect(screen.getByText('Terms')).toBeInTheDocument()
  })

  it('uses default copyright with current year', () => {
    const year = new Date().getFullYear()
    render(<Footer logo={<span>M</span>} />)
    expect(screen.getByText(new RegExp(`© ${year} Meridian`))).toBeInTheDocument()
  })

  it('uses custom copyright when provided', () => {
    render(<Footer logo={<span>M</span>} copyright="© ACME Inc." />)
    expect(screen.getByText('© ACME Inc.')).toBeInTheDocument()
  })

  it('does not render newsletter when not provided', () => {
    render(<Footer logo={<span>M</span>} />)
    expect(screen.queryByRole('textbox', { name: /email/i })).not.toBeInTheDocument()
  })

  it('does not render social block when not provided', () => {
    const { container } = render(<Footer logo={<span>M</span>} />)
    expect(container.querySelector('[aria-label="Instagram"]')).not.toBeInTheDocument()
  })

  it('merges custom className', () => {
    const { container } = render(<Footer logo={<span>M</span>} className="custom-footer" />)
    expect(container.querySelector('footer')?.className).toMatch(/custom-footer/)
  })
})
