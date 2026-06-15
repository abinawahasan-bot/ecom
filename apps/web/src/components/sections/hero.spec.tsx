import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Hero, type HeroAction } from './hero'

const baseImage = { src: '/hero.jpg', alt: 'Hand-thrown vase on a stone surface' }
const primary: HeroAction = { label: 'Shop the collection', href: '/shop' }

describe('Hero', () => {
  it('renders the title as an h1', () => {
    render(<Hero title="Considered objects." primaryAction={primary} image={baseImage} />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent('Considered objects.')
  })

  it('renders the subtitle as a separate line', () => {
    render(<Hero title="Considered." subtitle="Enduring." primaryAction={primary} image={baseImage} />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent('Considered.Enduring.')
  })

  it('renders eyebrow and body', () => {
    render(
      <Hero
        eyebrow="New collection"
        title="Quiet forms."
        body="Objects to live with for a decade."
        primaryAction={primary}
        image={baseImage}
      />,
    )
    expect(screen.getByTestId('hero-eyebrow')).toHaveTextContent('New collection')
    expect(screen.getByTestId('hero-body')).toHaveTextContent('Objects to live with for a decade.')
  })

  it('renders primary action with href', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} />)
    const link = screen.getByTestId('hero-primary-action')
    expect(link).toHaveAttribute('href', '/shop')
    expect(link).toHaveTextContent('Shop the collection')
  })

  it('renders secondary action when provided', () => {
    render(
      <Hero
        title="X"
        primaryAction={primary}
        secondaryAction={{ label: 'Read the story', href: '/about' }}
        image={baseImage}
      />,
    )
    const link = screen.getByTestId('hero-secondary-action')
    expect(link).toHaveAttribute('href', '/about')
  })

  it('hides secondary action when not provided', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} />)
    expect(screen.queryByTestId('hero-secondary-action')).not.toBeInTheDocument()
  })

  it('renders image with alt text', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} />)
    const img = screen.getByAltText('Hand-thrown vase on a stone surface')
    expect(img).toBeInTheDocument()
  })

  it('renders badge when provided', () => {
    render(
      <Hero title="X" primaryAction={primary} image={baseImage} badge="Just landed" />,
    )
    expect(screen.getByTestId('hero-badge')).toHaveTextContent('Just landed')
  })

  it('applies theme=dark classes', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} theme="dark" />)
    expect(screen.getByTestId('hero-section').className).toMatch(/bg-ink-900/)
  })

  it('applies theme=paper classes', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} theme="paper" />)
    expect(screen.getByTestId('hero-section').className).toMatch(/bg-paper-200/)
  })

  it('applies imagePosition=left classes', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} imagePosition="left" />)
    const section = screen.getByTestId('hero-section')
    expect(section.innerHTML).toMatch(/lg:grid-cols-\[1fr_minmax\(0,1\.1fr\)\]/)
  })

  it('applies imagePosition=bottom classes', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} imagePosition="bottom" />)
    const section = screen.getByTestId('hero-section')
    expect(section.innerHTML).toMatch(/aspect-\[16\/9\]/)
  })

  it('centers content when align=center', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} align="center" />)
    const section = screen.getByTestId('hero-section')
    expect(section.innerHTML).toMatch(/items-center text-center/)
  })

  it('has accessible landmark', () => {
    render(<Hero title="Considered objects" primaryAction={primary} image={baseImage} />)
    expect(screen.getByRole('region', { name: /considered objects/i })).toBeInTheDocument()
  })

  it('renders fullHeight layout', () => {
    render(<Hero title="X" primaryAction={primary} image={baseImage} fullHeight />)
    const section = screen.getByTestId('hero-section')
    expect(section.className).toMatch(/min-h-\[600px\]/)
  })

  it('renders custom action variants', () => {
    render(
      <Hero
        title="X"
        primaryAction={{ ...primary, variant: 'secondary' }}
        image={baseImage}
      />,
    )
    expect(screen.getByTestId('hero-primary-action').className).toMatch(/border-ink-900/)
  })
})
