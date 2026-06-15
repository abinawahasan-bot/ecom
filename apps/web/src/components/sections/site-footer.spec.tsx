import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Leaf } from 'lucide-react'
import { SiteFooter, type SiteFooterPromise } from './site-footer'

describe('SiteFooter', () => {
  it('renders the title', () => {
    render(<SiteFooter />)
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('renders default manifesto title', () => {
    render(<SiteFooter />)
    expect(screen.getByText(/buying less and buying better/)).toBeInTheDocument()
  })

  it('renders custom manifesto title and body', () => {
    render(
      <SiteFooter
        manifesto={{
          title: 'A different kind of company.',
          body: 'One that lasts.',
          href: '/about',
          hrefLabel: 'More',
        }}
      />,
    )
    expect(screen.getByText('A different kind of company.')).toBeInTheDocument()
    expect(screen.getByText('One that lasts.')).toBeInTheDocument()
  })

  it('renders manifesto CTA when href is provided', () => {
    render(<SiteFooter />)
    const cta = screen.getByTestId('site-footer-manifesto-cta')
    expect(cta).toHaveAttribute('href', '/about')
  })

  it('hides manifesto CTA when href is not provided', () => {
    render(<SiteFooter manifesto={{ title: 'X', body: 'Y' }} />)
    expect(screen.queryByTestId('site-footer-manifesto-cta')).not.toBeInTheDocument()
  })

  it('renders default promises', () => {
    render(<SiteFooter />)
    expect(screen.getByText('Considered materials')).toBeInTheDocument()
    expect(screen.getByText('Made to last')).toBeInTheDocument()
    expect(screen.getByText('Carbon labelled')).toBeInTheDocument()
  })

  it('renders custom promises', () => {
    const list: SiteFooterPromise[] = [{ icon: Leaf, title: 'Custom one', body: 'A custom promise' }]
    render(<SiteFooter promise={list} />)
    expect(screen.getByText('Custom one')).toBeInTheDocument()
    expect(screen.getByText('A custom promise')).toBeInTheDocument()
  })

  it('hides promises when array is empty', () => {
    render(<SiteFooter promise={[]} />)
    expect(screen.queryByTestId('site-footer-promises')).not.toBeInTheDocument()
  })

  it('renders logo when provided', () => {
    render(<SiteFooter logo={<span>MERIDIAN</span>} />)
    expect(screen.getByTestId('site-footer-logo')).toHaveTextContent('MERIDIAN')
  })

  it('renders image with alt text', () => {
    render(<SiteFooter image={{ src: '/brand.jpg', alt: 'Studio interior with a wood workbench', }} />)
    expect(screen.getByAltText('Studio interior with a wood workbench')).toBeInTheDocument()
  })

  it('applies theme=dark classes', () => {
    render(<SiteFooter theme="dark" />)
    expect(screen.getByTestId('site-footer').className).toMatch(/bg-ink-900/)
  })

  it('applies theme=paper background by default', () => {
    render(<SiteFooter />)
    expect(screen.getByTestId('site-footer').className).toMatch(/bg-paper-200/)
  })

  it('uses id for the section heading', () => {
    render(<SiteFooter id="brand" />)
    const section = document.getElementById('brand')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('brand-title')
  })
})
