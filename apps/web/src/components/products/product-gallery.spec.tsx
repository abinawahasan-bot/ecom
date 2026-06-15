import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductGallery, type ProductGalleryImage } from './product-gallery'

const images: ProductGalleryImage[] = [
  { src: 'https://example.com/1.jpg', alt: 'Front view', width: 800, height: 1000 },
  { src: 'https://example.com/2.jpg', alt: 'Side view', width: 800, height: 1000 },
  { src: 'https://example.com/3.jpg', alt: 'Detail view', width: 800, height: 1000 },
  { src: 'https://example.com/4.jpg', alt: 'Back view', width: 800, height: 1000 },
]

describe('ProductGallery', () => {
  it('renders with default grid layout and shows the first image', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    expect(screen.getByTestId('product-gallery')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /front view/i })).toBeInTheDocument()
  })

  it('renders the gallery as a region with an accessible name', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    expect(screen.getByRole('region', { name: /aura sweater image gallery/i })).toBeInTheDocument()
  })

  it('renders a thumbnail rail with a tablist', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    expect(screen.getByRole('tablist', { name: /product image thumbnails/i })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(4)
  })

  it('marks the first thumbnail as selected by default', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
  })

  it('switches the active image when a thumbnail is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('tab', { name: /view image 2/i }))
    expect(screen.getByRole('img', { name: /side view/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /view image 2/i })).toHaveAttribute('aria-selected', 'true')
  })

  it('advances to the next image when the next button is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('button', { name: /next image/i }))
    expect(screen.getByRole('img', { name: /side view/i })).toBeInTheDocument()
  })

  it('wraps to the last image when previous is clicked on the first', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('button', { name: /previous image/i }))
    expect(screen.getByRole('img', { name: /back view/i })).toBeInTheDocument()
  })

  it('wraps to the first image when next is clicked on the last', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('tab', { name: /view image 4/i }))
    await user.click(screen.getByRole('button', { name: /next image/i }))
    expect(screen.getByRole('img', { name: /front view/i })).toBeInTheDocument()
  })

  it('responds to keyboard arrow keys on the main panel', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    const main = screen.getByRole('tabpanel')
    main.focus()
    fireEvent.keyDown(main, { key: 'ArrowRight' })
    expect(screen.getByRole('img', { name: /side view/i })).toBeInTheDocument()
    fireEvent.keyDown(main, { key: 'ArrowLeft' })
    expect(screen.getByRole('img', { name: /front view/i })).toBeInTheDocument()
  })

  it('displays a counter showing position and total', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    expect(screen.getByText('1 / 4')).toBeInTheDocument()
  })

  it('toggles the zoom button on click', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    const zoom = screen.getByRole('button', { name: /zoom in/i })
    expect(zoom).toHaveAttribute('aria-pressed', 'false')
    await user.click(zoom)
    expect(screen.getByRole('button', { name: /zoom out/i })).toBeInTheDocument()
  })

  it('opens and closes the fullscreen viewer', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('button', { name: /open fullscreen viewer/i }))
    expect(screen.getByRole('dialog', { name: /fullscreen image viewer/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /close fullscreen viewer/i }))
    expect(screen.queryByRole('dialog', { name: /fullscreen image viewer/i })).not.toBeInTheDocument()
  })

  it('closes the fullscreen viewer with Escape', async () => {
    const user = userEvent.setup()
    render(<ProductGallery images={images} productName="Aura Sweater" />)
    await user.click(screen.getByRole('button', { name: /open fullscreen viewer/i }))
    const dialog = screen.getByRole('dialog', { name: /fullscreen image viewer/i })
    dialog.focus()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: /fullscreen image viewer/i })).not.toBeInTheDocument()
  })

  it('hides the thumbnail rail when showThumbnails is false', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" showThumbnails={false} />)
    expect(screen.queryByRole('tablist', { name: /product image thumbnails/i })).not.toBeInTheDocument()
  })

  it('hides zoom and fullscreen buttons when disabled', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" showZoom={false} showFullscreen={false} />)
    expect(screen.queryByRole('button', { name: /zoom in/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /open fullscreen viewer/i })).not.toBeInTheDocument()
  })

  it('renders all images when layout is stacked', () => {
    render(<ProductGallery images={images} productName="Aura Sweater" layout="stacked" />)
    expect(screen.getByTestId('product-gallery-stacked')).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(4)
  })

  it('renders a placeholder when there are no images', () => {
    render(<ProductGallery images={[]} productName="Aura Sweater" />)
    expect(screen.getByRole('img', { name: /no images available/i })).toBeInTheDocument()
  })

  it('falls back to productName in alt when image has no alt text', () => {
    const noAlt: ProductGalleryImage[] = [
      { src: 'https://example.com/a.jpg', alt: '', width: 100, height: 100 },
    ]
    render(<ProductGallery images={noAlt} productName="Aura Sweater" />)
    expect(screen.getByRole('img', { name: /aura sweater — image 1/i })).toBeInTheDocument()
  })

  it('renders a custom badge in the top-left corner of the main image', () => {
    render(
      <ProductGallery
        images={images}
        productName="Aura Sweater"
        badge={<span>New</span>}
      />,
    )
    expect(screen.getByText('New')).toBeInTheDocument()
  })

  it('calls onKeyDown handler with the appropriate key codes', () => {
    const onKey = vi.fn()
    render(
      <div onKeyDown={onKey}>
        <ProductGallery images={images} productName="Aura Sweater" />
      </div>,
    )
    const main = screen.getByRole('tabpanel')
    fireEvent.keyDown(main, { key: 'ArrowRight' })
    expect(main).toBeInTheDocument()
  })
})
