import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartCard } from './cart-card'

const baseProps = {
  id: 'line-1',
  href: '/p/vase',
  title: 'Hand-thrown vase',
  image: { src: '/vase.jpg', alt: 'Vase' },
  variant: 'Sand, Medium',
  unitPrice: { amount: 60, currency: 'USD' },
  lineTotal: { amount: 120, currency: 'USD' },
  quantity: 2,
  onQuantityChange: vi.fn(),
  onRemove: vi.fn(),
  onMoveToWishlist: vi.fn(),
}

describe('CartCard', () => {
  it('renders title, link, and image', () => {
    render(<CartCard {...baseProps} />)
    const links = screen.getAllByRole('link', { name: /hand-thrown vase/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', '/p/vase')
    expect(screen.getByAltText('Vase')).toBeInTheDocument()
  })

  it('renders variant label', () => {
    render(<CartCard {...baseProps} />)
    expect(screen.getByText('Sand, Medium')).toBeInTheDocument()
  })

  it('renders unit price and line total', () => {
    render(<CartCard {...baseProps} />)
    expect(screen.getByText('$60 each')).toBeInTheDocument()
    expect(screen.getByText('$120')).toBeInTheDocument()
  })

  it('renders current quantity in the input', () => {
    render(<CartCard {...baseProps} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    expect(input.value).toBe('2')
  })

  it('decrements quantity on minus click', async () => {
    const onQuantityChange = vi.fn()
    const user = userEvent.setup()
    render(<CartCard {...baseProps} onQuantityChange={onQuantityChange} />)
    await user.click(screen.getByRole('button', { name: /decrease/i }))
    expect(onQuantityChange).toHaveBeenCalledWith(1)
  })

  it('increments quantity on plus click', async () => {
    const onQuantityChange = vi.fn()
    const user = userEvent.setup()
    render(<CartCard {...baseProps} onQuantityChange={onQuantityChange} />)
    await user.click(screen.getByRole('button', { name: /increase/i }))
    expect(onQuantityChange).toHaveBeenCalledWith(3)
  })

  it('does not decrement below minQuantity', async () => {
    const onQuantityChange = vi.fn()
    const user = userEvent.setup()
    render(
      <CartCard
        {...baseProps}
        quantity={1}
        minQuantity={1}
        onQuantityChange={onQuantityChange}
      />,
    )
    const dec = screen.getByRole('button', { name: /decrease/i })
    expect(dec).toBeDisabled()
    await user.click(dec)
    expect(onQuantityChange).not.toHaveBeenCalled()
  })

  it('does not increment above maxQuantity', async () => {
    const onQuantityChange = vi.fn()
    const user = userEvent.setup()
    render(
      <CartCard
        {...baseProps}
        quantity={5}
        maxQuantity={5}
        onQuantityChange={onQuantityChange}
      />,
    )
    const inc = screen.getByRole('button', { name: /increase/i })
    expect(inc).toBeDisabled()
    await user.click(inc)
    expect(onQuantityChange).not.toHaveBeenCalled()
  })

  it('clamps manual input above maxQuantity', () => {
    const onQuantityChange = vi.fn()
    render(
      <CartCard
        {...baseProps}
        maxQuantity={5}
        onQuantityChange={onQuantityChange}
      />,
    )
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.change(input, { target: { value: '99' } })
    expect(onQuantityChange).toHaveBeenLastCalledWith(5)
  })

  it('clamps manual input below minQuantity', () => {
    const onQuantityChange = vi.fn()
    render(
      <CartCard
        {...baseProps}
        minQuantity={1}
        onQuantityChange={onQuantityChange}
      />,
    )
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.change(input, { target: { value: '0' } })
    expect(onQuantityChange).toHaveBeenLastCalledWith(1)
  })

  it('calls onRemove when remove button is clicked', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(<CartCard {...baseProps} onRemove={onRemove} />)
    await user.click(screen.getByRole('button', { name: /remove/i }))
    expect(onRemove).toHaveBeenCalled()
  })

  it('calls onMoveToWishlist when move-to-wishlist button is clicked', () => {
    const onMoveToWishlist = vi.fn()
    render(<CartCard {...baseProps} onMoveToWishlist={onMoveToWishlist} />)
    const saveBtn = screen.getByText(/save/i)
    fireEvent.click(saveBtn)
    expect(onMoveToWishlist).toHaveBeenCalled()
  })

  it('renders out-of-stock message', () => {
    render(<CartCard {...baseProps} stockStatus="out_of_stock" />)
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument()
  })

  it('does not render gift wrap option when giftWrappable is false', () => {
    render(<CartCard {...baseProps} giftWrappable={false} onToggleGiftWrap={() => {}} />)
    expect(screen.queryByLabelText(/gift wrap/i)).not.toBeInTheDocument()
  })

  it('renders gift wrap option when giftWrappable is true and callback provided', async () => {
    const onToggleGiftWrap = vi.fn()
    const user = userEvent.setup()
    render(
      <CartCard
        {...baseProps}
        giftWrappable
        onToggleGiftWrap={onToggleGiftWrap}
      />,
    )
    const cb = screen.getByLabelText(/gift wrap/i)
    await user.click(cb)
    expect(onToggleGiftWrap).toHaveBeenCalledWith(true)
  })

  it('marks gift wrap as checked when giftWrapped is true', () => {
    render(
      <CartCard
        {...baseProps}
        giftWrappable
        giftWrapped
        onToggleGiftWrap={() => {}}
      />,
    )
    expect(screen.getByLabelText(/gift wrap/i)).toBeChecked()
  })

  it('readOnly disables quantity controls', () => {
    render(<CartCard {...baseProps} readOnly />)
    expect(screen.getByRole('button', { name: /increase/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled()
    expect(screen.getByRole('spinbutton')).toBeDisabled()
  })

  it('shows loading state on remove', () => {
    render(<CartCard {...baseProps} removalLoading />)
    expect(screen.getByRole('button', { name: /remove/i })).toBeDisabled()
  })

  it('renders low-stock message when stockStatus is low_stock', () => {
    render(<CartCard {...baseProps} stockStatus="low_stock" stockMessage="Only 3 left" />)
    expect(screen.getByText('Only 3 left')).toBeInTheDocument()
  })
})
