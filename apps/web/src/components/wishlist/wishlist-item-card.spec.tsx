import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistItemCard } from './wishlist-item-card'
import { sampleWishlistItems } from './sample-data'

const AURA = sampleWishlistItems[0]!
const TUNDRA = sampleWishlistItems[1]!
const GLACIER = sampleWishlistItems[2]!

describe('WishlistItemCard', () => {
  it('renders item name and link', () => {
    render(<WishlistItemCard item={AURA} />)
    const links = screen.getAllByRole('link', { name: /aura sweater/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', '/shop/aura-sweater')
  })

  it('renders item price', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByText('$128')).toBeInTheDocument()
  })

  it('renders compare-at price when on sale', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByText('$168')).toBeInTheDocument()
  })

  it('does not render compare-at price when not on sale', () => {
    render(<WishlistItemCard item={TUNDRA} />)
    expect(screen.queryByText(/line-through/i)).not.toBeInTheDocument()
  })

  it('renders brand', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByText(/meridian/i)).toBeInTheDocument()
  })

  it('renders variants', () => {
    render(<WishlistItemCard item={AURA} />)
    const list = screen.getByRole('list', { name: /selected options/i })
    expect(within(list).getByText(/slate/i)).toBeInTheDocument()
    expect(within(list).getByText(/m/i)).toBeInTheDocument()
  })

  it('renders the note when present', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByText(/save for autumn layering/i)).toBeInTheDocument()
  })

  it('does not render the note when absent', () => {
    render(<WishlistItemCard item={TUNDRA} />)
    expect(screen.queryByLabelText(/your note/i)).not.toBeInTheDocument()
  })

  it('renders "In stock" status when in stock and not low', () => {
    render(<WishlistItemCard item={TUNDRA} />)
    expect(screen.getByText(/in stock/i)).toBeInTheDocument()
  })

  it('renders "Low stock" status when low', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByText(/low stock/i)).toBeInTheDocument()
  })

  it('renders "Out of stock" status when not in stock', () => {
    render(<WishlistItemCard item={GLACIER} />)
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument()
  })

  it('disables Add to bag when out of stock', () => {
    render(<WishlistItemCard item={GLACIER} onAddToBag={() => {}} />)
    expect(screen.getByRole('button', { name: /notify me/i })).toBeDisabled()
  })

  it('calls onAddToBag with quantity when clicked', async () => {
    const user = userEvent.setup()
    const onAddToBag = vi.fn()
    render(<WishlistItemCard item={AURA} onAddToBag={onAddToBag} defaultQuantity={2} />)
    await user.click(screen.getByRole('button', { name: /add to bag/i }))
    expect(onAddToBag).toHaveBeenCalledWith(AURA, 2)
  })

  it('shows loading state when addingToBag', () => {
    render(<WishlistItemCard item={AURA} onAddToBag={() => {}} addingToBag />)
    expect(screen.getByText(/adding…/i)).toBeInTheDocument()
  })

  it('renders selection checkbox when selectable', () => {
    render(<WishlistItemCard item={AURA} selectable selected onSelectionChange={() => {}} />)
    expect(screen.getByRole('checkbox', { name: /select aura sweater/i })).toBeChecked()
  })

  it('fires onSelectionChange when checkbox toggled', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<WishlistItemCard item={AURA} selectable onSelectionChange={onSelectionChange} />)
    await user.click(screen.getByRole('checkbox', { name: /select aura sweater/i }))
    expect(onSelectionChange).toHaveBeenCalledWith(true)
  })

  it('renders Move to bag button when onMoveToBag provided', () => {
    const onMoveToBag = vi.fn()
    render(<WishlistItemCard item={AURA} onMoveToBag={onMoveToBag} showMoveToBag />)
    expect(screen.getByRole('button', { name: /move to bag/i })).toBeInTheDocument()
  })

  it('calls onMoveToBag when Move to bag is clicked', async () => {
    const user = userEvent.setup()
    const onMoveToBag = vi.fn()
    render(<WishlistItemCard item={AURA} onMoveToBag={onMoveToBag} showMoveToBag />)
    await user.click(screen.getByRole('button', { name: /move to bag/i }))
    expect(onMoveToBag).toHaveBeenCalledWith(AURA)
  })

  it('shows Edit note button when onEditNote provided', async () => {
    const user = userEvent.setup()
    const onEditNote = vi.fn()
    render(<WishlistItemCard item={AURA} onEditNote={onEditNote} showEditNote />)
    await user.click(screen.getByRole('button', { name: /edit note/i }))
    expect(onEditNote).toHaveBeenCalledWith(AURA)
  })

  it('changes quantity via stepper', async () => {
    const user = userEvent.setup()
    const onAddToBag = vi.fn()
    render(<WishlistItemCard item={AURA} onAddToBag={onAddToBag} />)
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    await user.click(screen.getByRole('button', { name: /increase quantity/i }))
    await user.click(screen.getByRole('button', { name: /add to bag/i }))
    expect(onAddToBag).toHaveBeenCalledWith(AURA, 3)
  })

  it('respects controlled quantity', async () => {
    const user = userEvent.setup()
    const onAddToBag = vi.fn()
    render(<WishlistItemCard item={AURA} onAddToBag={onAddToBag} quantity={5} />)
    await user.click(screen.getByRole('button', { name: /add to bag/i }))
    expect(onAddToBag).toHaveBeenCalledWith(AURA, 5)
  })

  it('renders remove button by default', () => {
    render(<WishlistItemCard item={AURA} />)
    expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument()
  })

  it('hides remove button when showRemove=false', () => {
    render(<WishlistItemCard item={AURA} showRemove={false} />)
    expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument()
  })

  it('applies grid layout', () => {
    const { container } = render(<WishlistItemCard item={AURA} layout="grid" />)
    const article = container.querySelector('article')
    expect(article?.className).toMatch(/flex-col/)
  })

  it('uses aria-labelledby with item name', () => {
    render(<WishlistItemCard item={AURA} />)
    const heading = screen.getByRole('heading', { level: 3 })
    expect(heading).toHaveAttribute('id', `wl-${AURA.id}-name`)
  })
})
