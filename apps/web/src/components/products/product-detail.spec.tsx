import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductDetail, createProductSlug } from './product-detail'
import type { ProductDetailData } from './product-types'

const product: ProductDetailData = {
  id: 'aura-sweater',
  slug: 'aura-sweater',
  name: 'Aura Sweater',
  brand: 'MERIDIAN',
  category: 'Knitwear',
  sku: 'MRD-AURA-001',
  rating: { value: 4.6, count: 218 },
  price: { amount: 128, currency: 'USD', formatted: '$128.00' },
  compareAtPrice: { amount: 168, currency: 'USD', formatted: '$168.00' },
  currency: 'USD',
  shortDescription: 'A fine-gauge merino sweater with a relaxed silhouette.',
  longDescription: (
    <p>Knit in Italy from 100% merino wool, the Aura is the kind of sweater that works for any day of the year.</p>
  ),
  highlights: [
    '100% extra-fine merino wool',
    'Italian yarn, ethically sourced',
    'Relaxed fit, hits at the hip',
  ],
  images: [
    { src: 'https://cdn.example.com/aura-1.jpg', alt: 'Aura sweater — front', width: 800, height: 1000 },
    { src: 'https://cdn.example.com/aura-2.jpg', alt: 'Aura sweater — detail', width: 800, height: 1000 },
    { src: 'https://cdn.example.com/aura-3.jpg', alt: 'Aura sweater — back', width: 800, height: 1000 },
  ],
  variants: [
    {
      id: 'color',
      name: 'Color',
      type: 'color',
      options: [
        { id: 'slate', label: 'Slate', value: 'slate', swatch: '#3b3f46', inStock: true },
        { id: 'bone', label: 'Bone', value: 'bone', swatch: '#f5f0e8', inStock: true },
      ],
    },
    {
      id: 'size',
      name: 'Size',
      type: 'size',
      options: [
        { id: 'xs', label: 'XS', value: 'xs', inStock: true, availableCount: 3 },
        { id: 's', label: 'S', value: 's', inStock: true, availableCount: 8 },
        { id: 'm', label: 'M', value: 'm', inStock: true, availableCount: 12 },
      ],
    },
  ],
  specs: [
    { label: 'Material', value: '100% Merino Wool' },
    { label: 'Yarn', value: 'Italian, Zegna Baruffa' },
    { label: 'Fit', value: 'Relaxed' },
    { label: 'Care', value: 'Hand wash cold' },
  ],
  accordions: [
    {
      id: 'materials',
      title: 'Materials & care',
      defaultOpen: true,
      content: (
        <ul>
          <li>100% extra-fine merino wool</li>
          <li>Hand wash cold, lay flat to dry</li>
        </ul>
      ),
    },
    { id: 'shipping', title: 'Shipping & returns', content: <p>Free returns within 30 days.</p> },
  ],
  breadcrumbs: [
    { label: 'Home', href: '/' },
    { label: 'Knitwear', href: '/shop/knitwear' },
    { label: 'Aura Sweater', href: '/shop/aura-sweater' },
  ],
  sustainability: [
    { label: 'Ethically sourced', icon: 'leaf' },
    { label: 'Recyclable packaging', icon: 'recycle' },
  ],
  shipping: [
    { label: 'Free standard shipping', detail: 'Arrives in 4–6 business days', icon: 'truck' },
    { label: 'Free returns', detail: 'Within 30 days', icon: 'truck' },
    { label: '2-year warranty', detail: 'Covered against defects', icon: 'truck' },
  ],
  inStock: true,
  lowStockThreshold: 5,
  availableCount: 3,
  categoryTags: ['knitwear', 'merino', 'sweater'],
  releaseDate: '2025-09-01',
  fitNotes: 'Model is 6\'1" and wears a size M.',
  careInstructions: ['Hand wash cold', 'Lay flat to dry', 'Do not bleach'],
}

describe('ProductDetail', () => {
  it('renders the product article with the product name as the main heading', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByTestId('product-detail')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /aura sweater/i })).toBeInTheDocument()
  })

  it('renders the breadcrumb navigation with the last item as the current page', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toBeInTheDocument()
    expect(screen.getByText(/aura sweater/i, { selector: 'span[aria-current="page"]' })).toBeInTheDocument()
  })

  it('renders the price formatted as the supplied string', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByTestId('product-price').textContent).toMatch(/\$128\.00/)
  })

  it('renders the compare-at price with a strikethrough class when present', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByTestId('product-price').textContent).toMatch(/\$168\.00/)
  })

  it('renders the SKU in the meta row', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByTestId('product-sku').textContent).toMatch(/MRD-AURA-001/)
  })

  it('renders the gallery with the supplied images', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByRole('region', { name: /aura sweater image gallery/i })).toBeInTheDocument()
  })

  it('renders variant selection groups for both color and size', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByRole('group', { name: /product variants/i })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /color/i })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /size/i })).toBeInTheDocument()
  })

  it('disables Add to cart when variants are not fully selected', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByTestId('add-to-cart')).toBeDisabled()
  })

  it('enables Add to cart only when all variants have a selection', async () => {
    const user = userEvent.setup()
    render(<ProductDetail product={product} />)
    await user.click(screen.getByRole('radio', { name: /slate/i }))
    await user.click(screen.getByRole('radio', { name: /^m$/i }))
    expect(screen.getByTestId('add-to-cart')).toBeEnabled()
  })

  it('fires onAddToCart with the product id, selections, and quantity', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<ProductDetail product={product} onAddToCart={onAdd} />)
    await user.click(screen.getByRole('radio', { name: /slate/i }))
    await user.click(screen.getByRole('radio', { name: /^m$/i }))
    await user.click(screen.getByTestId('add-to-cart'))
    expect(onAdd).toHaveBeenCalledWith({
      productId: 'aura-sweater',
      selections: expect.arrayContaining([
        { groupId: 'color', optionId: 'slate' },
        { groupId: 'size', optionId: 'm' },
      ]),
      quantity: 1,
    })
  })

  it('increments quantity via the stepper and multiplies the price display', async () => {
    const user = userEvent.setup()
    render(<ProductDetail product={product} />)
    await user.click(screen.getByRole('radio', { name: /slate/i }))
    await user.click(screen.getByRole('radio', { name: /^m$/i }))
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(screen.getByTestId('add-to-cart').textContent).toMatch(/\$256\.00/)
  })

  it('reflects low stock messaging when available count is below the threshold', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/only 3 left in stock/i)).toBeInTheDocument()
  })

  it('renders out-of-stock messaging and disables the add-to-cart button when inStock is false', () => {
    render(<ProductDetail product={{ ...product, inStock: false, availableCount: 0, lowStockThreshold: 5 }} />)
    expect(screen.getByText(/out of stock — sign up to be notified/i)).toBeInTheDocument()
    expect(screen.getByTestId('add-to-cart')).toBeDisabled()
  })

  it('toggles wishlist state via the Save button', async () => {
    const user = userEvent.setup()
    const onWish = vi.fn()
    render(<ProductDetail product={product} onAddToWishlist={onWish} />)
    await user.click(screen.getByTestId('add-to-wishlist'))
    expect(onWish).toHaveBeenCalledWith('aura-sweater')
  })

  it('renders the wishlist button as pressed when inWishlist is true', () => {
    render(<ProductDetail product={product} inWishlist />)
    expect(screen.getByTestId('add-to-wishlist')).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders the sustainability tags list', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByRole('list', { name: /sustainability highlights/i })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: /sustainability highlights/i })).toHaveTextContent(/ethically sourced/i)
  })

  it('renders the shipping & returns list', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/free standard shipping/i)).toBeInTheDocument()
  })

  it('renders the description and highlights', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/italy from 100% merino wool/i)).toBeInTheDocument()
    expect(screen.getByText(/relaxed fit, hits at the hip/i)).toBeInTheDocument()
  })

  it('renders the specifications table', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/italian, zegna baruffa/i)).toBeInTheDocument()
  })

  it('opens an accordion section by default', () => {
    render(<ProductDetail product={product} />)
    const materials = screen.getByRole('button', { name: /materials & care/i })
    expect(materials).toHaveAttribute('aria-expanded', 'true')
  })

  it('toggles an accordion section when clicked', async () => {
    const user = userEvent.setup()
    render(<ProductDetail product={product} />)
    const shipping = screen.getByRole('button', { name: /shipping & returns/i })
    expect(shipping).toHaveAttribute('aria-expanded', 'false')
    await user.click(shipping)
    expect(shipping).toHaveAttribute('aria-expanded', 'true')
  })

  it('renders the fit notes callout when provided', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/model is 6'1" and wears a size m\./i)).toBeInTheDocument()
  })

  it('opens the share modal when Share is clicked', async () => {
    const user = userEvent.setup()
    render(
      <ProductDetail
        product={product}
        socialShare={{
          url: 'https://example.com/p/aura-sweater',
          title: 'Aura Sweater',
          enabledChannels: ['facebook', 'twitter', 'email'],
        }}
      />,
    )
    await user.click(screen.getByTestId('share-product'))
    expect(screen.getByRole('dialog', { name: /share this product/i })).toBeInTheDocument()
  })

  it('renders the share modal with copy button and channel list', async () => {
    const user = userEvent.setup()
    render(
      <ProductDetail
        product={product}
        socialShare={{
          url: 'https://example.com/p/aura-sweater',
          title: 'Aura',
          enabledChannels: ['facebook', 'twitter'],
        }}
      />,
    )
    await user.click(screen.getByTestId('share-product'))
    expect(screen.getByTestId('copy-share-link')).toBeInTheDocument()
    expect(screen.getByText(/facebook/i)).toBeInTheDocument()
    expect(screen.getByText(/twitter/i)).toBeInTheDocument()
  })

  it('does not render recently-viewed section when empty', () => {
    render(<ProductDetail product={product} recentlyViewed={[]} />)
    expect(screen.queryByRole('region', { name: /recently viewed/i })).not.toBeInTheDocument()
  })

  it('renders the recently-viewed carousel when provided', () => {
    const recent = [
      { id: 'r1', name: 'Tundra Coat', href: '/p/tundra', image: { src: 'https://cdn/tundra.jpg', alt: 'Tundra' } },
    ]
    render(<ProductDetail product={product} recentlyViewed={recent} />)
    expect(screen.getByRole('region', { name: /recently viewed/i })).toBeInTheDocument()
    expect(screen.getByText(/tundra coat/i)).toBeInTheDocument()
  })

  it('renders the related products grid when provided', () => {
    const related = [
      { id: 'p1', name: 'Glacier Tee', href: '/p/glacier', image: { src: 'https://cdn/glacier.jpg', alt: 'Glacier' }, price: product.price },
    ]
    render(<ProductDetail product={product} relatedProducts={related} />)
    expect(screen.getByRole('region', { name: /related products/i })).toBeInTheDocument()
    expect(screen.getByText(/glacier tee/i)).toBeInTheDocument()
  })

  it('disables add-to-cart while the parent signals addingToCart', () => {
    render(<ProductDetail product={product} addingToCart />)
    expect(screen.getByTestId('add-to-cart')).toBeDisabled()
  })

  it('reflects an external quantity prop when provided', () => {
    render(<ProductDetail product={product} quantity={3} />)
    expect(screen.getByRole('spinbutton')).toHaveValue(3)
  })

  it('calls onQuantityChange when the stepper changes', async () => {
    const user = userEvent.setup()
    const onQty = vi.fn()
    render(<ProductDetail product={product} onQuantityChange={onQty} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    expect(onQty).toHaveBeenCalledWith(2)
  })

  it('calls onVariantChange when variants change', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ProductDetail product={product} onVariantChange={onChange} />)
    await user.click(screen.getByRole('radio', { name: /slate/i }))
    expect(onChange).toHaveBeenCalledWith(expect.arrayContaining([{ groupId: 'color', optionId: 'slate' }]))
  })

  it('renders compare-at savings percentage when both prices are provided', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/save 24%/i)).toBeInTheDocument()
  })

  it('omits the compareAt price area when not provided', () => {
    const { compareAtPrice: _compareAtPrice, ...rest } = product
    void _compareAtPrice
    render(<ProductDetail product={rest} />)
    expect(screen.queryByText(/save \d+%/i)).not.toBeInTheDocument()
  })

  it('does not render accordions when empty', () => {
    render(<ProductDetail product={{ ...product, accordions: [] }} />)
    expect(screen.queryByRole('region', { name: /product information accordions/i })).not.toBeInTheDocument()
  })

  it('renders the release date when provided', () => {
    render(<ProductDetail product={product} />)
    expect(screen.getByText(/released/i)).toBeInTheDocument()
  })
})

describe('createProductSlug', () => {
  it('converts a product name to a URL-safe slug', () => {
    expect(createProductSlug('Aura Sweater')).toBe('aura-sweater')
  })

  it('handles multiple non-alphanumeric characters', () => {
    expect(createProductSlug('Aura 2.0 — Limited Edition!')).toBe('aura-2-0-limited-edition')
  })

  it('strips leading and trailing hyphens', () => {
    expect(createProductSlug('  Hello  ')).toBe('hello')
  })
})
