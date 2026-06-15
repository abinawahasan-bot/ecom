import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Editorial, type EditorialArticle } from './editorial'

const articles: EditorialArticle[] = [
  {
    id: 'a1',
    title: 'On the slow loom',
    excerpt: 'A morning with a third-generation weaver in the Cotswolds.',
    href: '/journal/slow-loom',
    image: { src: '/j1.jpg', alt: 'Weaver at loom' },
    category: 'Makers',
    readingTime: 6,
    publishedAt: '2026-05-12T10:00:00Z',
    author: { name: 'Iris Hall' },
  },
  {
    id: 'a2',
    title: 'Why we still repair',
    excerpt: 'Repair is the most sustainable act we know.',
    href: '/journal/repair',
    image: { src: '/j2.jpg', alt: 'Mending a sleeve' },
    category: 'Notes',
    readingTime: 4,
  },
  {
    id: 'a3',
    title: 'A vocabulary of quiet',
    excerpt: 'Words for the kind of design that does not announce itself.',
    href: '/journal/quiet',
    image: { src: '/j3.jpg', alt: 'Stone surface' },
    category: 'Essay',
    readingTime: 8,
  },
]

describe('Editorial', () => {
  it('renders the title', () => {
    render(<Editorial articles={articles} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Journal' })).toBeInTheDocument()
  })

  it('renders the eyebrow', () => {
    render(<Editorial eyebrow="Field notes" articles={articles} />)
    expect(screen.getByText('Field notes')).toBeInTheDocument()
  })

  it('renders the default description', () => {
    render(<Editorial articles={articles} />)
    expect(screen.getByText(/Field notes, maker conversations/)).toBeInTheDocument()
  })

  it('renders custom description', () => {
    render(<Editorial description="Quiet pieces about making." articles={articles} />)
    expect(screen.getByText('Quiet pieces about making.')).toBeInTheDocument()
  })

  it('renders all articles in grid layout', () => {
    render(<Editorial articles={articles} layout="grid" />)
    expect(screen.getByText('On the slow loom')).toBeInTheDocument()
    expect(screen.getByText('Why we still repair')).toBeInTheDocument()
    expect(screen.getByText('A vocabulary of quiet')).toBeInTheDocument()
  })

  it('renders category, reading time, and date metadata', () => {
    render(<Editorial articles={articles} layout="grid" />)
    expect(screen.getByText('Makers')).toBeInTheDocument()
    expect(screen.getByText(/6 min read/)).toBeInTheDocument()
    expect(screen.getByText(/May 12, 2026/)).toBeInTheDocument()
  })

  it('renders feature layout with first article as feature', () => {
    const { container } = render(<Editorial articles={articles} layout="feature" />)
    expect(container.innerHTML).toMatch(/lg:flex-row/)
  })

  it('renders list layout', () => {
    const { container } = render(<Editorial articles={articles} layout="list" />)
    expect(container.innerHTML).toMatch(/divide-y/)
  })

  it('renders CTA when href is provided', () => {
    render(<Editorial articles={articles} href="/journal" hrefLabel="All stories" />)
    const cta = screen.getByTestId('editorial-cta')
    expect(cta).toHaveAttribute('href', '/journal')
    expect(cta).toHaveTextContent('All stories')
  })

  it('hides CTA when href is not provided', () => {
    render(<Editorial articles={articles} />)
    expect(screen.queryByTestId('editorial-cta')).not.toBeInTheDocument()
  })

  it('applies theme=dark classes', () => {
    render(<Editorial articles={articles} theme="dark" />)
    expect(screen.getByTestId('editorial-section').className).toMatch(/bg-ink-900/)
  })

  it('renders nothing when articles array is empty', () => {
    const { container } = render(<Editorial articles={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders author name', () => {
    render(<Editorial articles={articles} layout="grid" />)
    expect(screen.getByText(/By Iris Hall/)).toBeInTheDocument()
  })

  it('uses id for the section', () => {
    render(<Editorial id="journal" articles={articles} />)
    const section = document.getElementById('journal')
    expect(section).toBeInTheDocument()
    expect(section?.querySelector('h2')?.id).toBe('journal-title')
  })
})
