import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartSummaryPanel } from './cart-summary'
import { useCartStore } from './cart-store'
import { sampleCartItems } from './sample-data'
import type { CartItem } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function itemAt(index: number): CartItem {
  const item = sampleCartItems[index]
  if (!item) throw new Error(`sampleCartItems[${index}] missing`)
  return item
}

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

describe('CartSummaryPanel', () => {
  beforeEach(() => {
    resetStore()
  })

  it('renders default title "Order summary"', () => {
    render(<CartSummaryPanel />)
    expect(screen.getByText('Order summary')).toBeInTheDocument()
  })

  it('hides title when showTitle=false', () => {
    render(<CartSummaryPanel showTitle={false} />)
    expect(screen.queryByText('Order summary')).toBeNull()
  })

  it('uses custom title', () => {
    render(<CartSummaryPanel title="Your bag" />)
    expect(screen.getByText('Your bag')).toBeInTheDocument()
  })

  it('renders 0 unique items when cart empty', () => {
    render(<CartSummaryPanel />)
    expect(screen.getByText('0')).toBeInTheDocument()
  })

  it('shows unique item count and units', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText(/6 units/)).toBeInTheDocument()
  })

  it('uses singular "unit" when count=1', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByText(/1 unit/)).toBeInTheDocument()
  })

  it('subtotal equals sum of price*qty', () => {
    const expected = 248 * 1 + 595 * 1 + 220 * 1 + 165 * 2 + 95 * 1
    expect(expected).toBe(1488)
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getAllByText('$1,488').length).toBeGreaterThan(0)
  })

  it('shows savings row when items have compareAtPrice', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByText('Savings')).toBeInTheDocument()
    expect(screen.getByText(/−\$47/)).toBeInTheDocument()
  })

  it('hides savings row when no savings', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(1)], hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.queryByText('Savings')).toBeNull()
  })

  it('renders shipping row', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByText(/shipping/i)).toBeInTheDocument()
  })

  it('shows "Free" when free-shipping threshold met', () => {
    const highValue = [
      { ...itemAt(1), price: { amount: 500, currency: 'USD' as const } },
    ]
    act(() => {
      useCartStore.setState({ items: highValue, hydrated: false })
    })
    render(
      <CartSummaryPanel
        shippingPolicy={{ amount: 10, currency: 'USD', free: false, threshold: 100 }}
      />,
    )
    expect(screen.getAllByText('Free').length).toBeGreaterThan(0)
  })

  it('shows free-shipping progress when threshold not met', () => {
    act(() => {
      useCartStore.setState({
        items: [{ ...itemAt(4), price: { amount: 95, currency: 'USD' as const } }],
        hydrated: false,
      })
    })
    render(
      <CartSummaryPanel
        shippingPolicy={{ amount: 10, currency: 'USD', free: false, threshold: 200 }}
      />,
    )
    expect(screen.getByText(/for free shipping/i)).toBeInTheDocument()
  })

  it('shows "qualify for free shipping" when over threshold', () => {
    act(() => {
      useCartStore.setState({
        items: [{ ...itemAt(1), price: { amount: 500, currency: 'USD' as const } }],
        hydrated: false,
      })
    })
    render(
      <CartSummaryPanel
        shippingPolicy={{ amount: 10, currency: 'USD', free: false, threshold: 100 }}
      />,
    )
    expect(screen.getByText(/qualify for free shipping/i)).toBeInTheDocument()
  })

  it('renders free-shipping progress bar with proper aria', () => {
    act(() => {
      useCartStore.setState({
        items: [{ ...itemAt(0), price: { amount: 100, currency: 'USD' as const } }],
        hydrated: false,
      })
    })
    render(
      <CartSummaryPanel
        shippingPolicy={{ amount: 10, currency: 'USD', free: false, threshold: 200 }}
      />,
    )
    const bar = screen.getByRole('progressbar', { name: /free shipping progress/i })
    expect(bar).toBeInTheDocument()
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '200')
    expect(bar).toHaveAttribute('aria-valuenow', '100')
  })

  it('hides free-shipping progress when no threshold policy', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.queryByRole('progressbar', { name: /free shipping progress/i })).toBeNull()
  })

  it('shows estimated tax row', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(
      <CartSummaryPanel
        taxPolicy={{ rate: 10, label: 'Sales tax' }}
      />,
    )
    expect(screen.getByText('Sales tax')).toBeInTheDocument()
  })

  it('renders estimated total', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByText('Estimated total')).toBeInTheDocument()
  })

  it('renders promo-code input when showPromoCode=true', () => {
    render(<CartSummaryPanel showPromoCode promoCode="" />)
    expect(screen.getByLabelText(/promo code/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /apply/i })).toBeInTheDocument()
  })

  it('hides promo-code input when showPromoCode=false', () => {
    render(<CartSummaryPanel />)
    expect(screen.queryByLabelText(/promo code/i)).toBeNull()
  })

  it('promo apply button disabled when no code', () => {
    render(<CartSummaryPanel showPromoCode promoCode="" />)
    expect(screen.getByRole('button', { name: /apply/i })).toBeDisabled()
  })

  it('promo apply button enabled when code present', () => {
    render(<CartSummaryPanel showPromoCode promoCode="MERIDIAN10" />)
    expect(screen.getByRole('button', { name: /apply/i })).not.toBeDisabled()
  })

  it('calls onPromoCodeChange when input typed', async () => {
    const user = userEvent.setup()
    let value = ''
    render(
      <CartSummaryPanel
        showPromoCode
        promoCode={value}
        onPromoCodeChange={v => {
          value = v
        }}
      />,
    )
    const input = screen.getByLabelText(/promo code/i) as HTMLInputElement
    await user.type(input, 'M')
    expect(value).toBe('M')
  })

  it('calls onPromoCodeApply when apply clicked', async () => {
    const user = userEvent.setup()
    let applied = ''
    render(
      <CartSummaryPanel
        showPromoCode
        promoCode="MERIDIAN10"
        onPromoCodeApply={code => {
          applied = code
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: /apply/i }))
    expect(applied).toBe('MERIDIAN10')
  })

  it('shows "Applying…" when promoApplying=true', () => {
    render(
      <CartSummaryPanel showPromoCode promoCode="MERIDIAN10" promoApplying />,
    )
    expect(screen.getByRole('button', { name: /applying/i })).toBeInTheDocument()
  })

  it('shows promo error when promoError set', () => {
    render(
      <CartSummaryPanel
        showPromoCode
        promoCode="BAD"
        promoError="Invalid code"
      />,
    )
    const input = screen.getByLabelText(/promo code/i)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid code')
  })

  it('shows applied promo state when appliedPromoCode set', () => {
    render(
      <CartSummaryPanel
        showPromoCode
        appliedPromoCode="MERIDIAN10"
        promoAppliedLabel="10% off"
      />,
    )
    expect(screen.getByText('10% off')).toBeInTheDocument()
  })

  it('renders discount row when discount prop set', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(
      <CartSummaryPanel
        discount={{
          code: 'WELCOME',
          type: 'percentage',
          value: 10,
          label: '10% off',
          amount: { amount: 0, currency: 'USD' },
        }}
      />,
    )
    expect(screen.getByText('Discount')).toBeInTheDocument()
    expect(screen.getByText('(WELCOME)')).toBeInTheDocument()
  })

  it('renders checkout button by default', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getByRole('button', { name: /secure checkout/i })).toBeInTheDocument()
  })

  it('uses custom checkoutLabel', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel checkoutLabel="Proceed to pay" />)
    expect(screen.getByRole('button', { name: /proceed to pay/i })).toBeInTheDocument()
  })

  it('hides checkout button when showCheckoutButton=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel showCheckoutButton={false} />)
    expect(screen.queryByRole('button', { name: /secure checkout/i })).toBeNull()
  })

  it('renders link when checkoutHref provided', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel checkoutHref="/checkout" />)
    expect(screen.getByRole('link', { name: /secure checkout/i })).toBeInTheDocument()
  })

  it('calls onCheckout when checkout button clicked', async () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    let called = 0
    const user = userEvent.setup()
    render(<CartSummaryPanel onCheckout={() => (called += 1)} />)
    await user.click(screen.getByRole('button', { name: /secure checkout/i }))
    expect(called).toBe(1)
  })

  it('disables checkout link when no items', () => {
    render(<CartSummaryPanel checkoutHref="/checkout" />)
    const link = screen.getByRole('link', { name: /secure checkout/i })
    expect(link).toHaveAttribute('aria-disabled', 'true')
  })

  it('renders continue-shopping link', () => {
    render(<CartSummaryPanel />)
    const link = screen.getByRole('link', { name: /continue shopping/i })
    expect(link).toHaveAttribute('href', '/shop')
  })

  it('uses custom continueShoppingHref', () => {
    render(<CartSummaryPanel continueShoppingHref="/collections" />)
    const link = screen.getByRole('link', { name: /continue shopping/i })
    expect(link).toHaveAttribute('href', '/collections')
  })

  it('hides continue-shopping when showContinueShopping=false', () => {
    render(<CartSummaryPanel showContinueShopping={false} />)
    expect(screen.queryByRole('link', { name: /continue shopping/i })).toBeNull()
  })

  it('renders checkout note when provided', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel checkoutNote="Free returns within 30 days" />)
    expect(screen.getByRole('note')).toHaveTextContent('Free returns within 30 days')
  })

  it('hides item count when showItemCount=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel showItemCount={false} />)
    expect(screen.queryByText(/units/)).toBeNull()
  })

  it('hides subtotal when showSubtotal=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel showSubtotal={false} />)
    expect(screen.queryByText('Subtotal')).toBeNull()
  })

  it('hides shipping when showShipping=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel showShipping={false} />)
    expect(screen.queryByText(/shipping/i)).toBeNull()
  })

  it('hides tax when showTax=false', () => {
    act(() => {
      useCartStore.setState({ items: sampleCartItems, hydrated: false })
    })
    render(<CartSummaryPanel showTax={false} />)
    expect(screen.queryByText(/estimated tax/i)).toBeNull()
  })

  it('reads from useCart when items not passed', () => {
    act(() => {
      useCartStore.setState({ items: [itemAt(0)], hydrated: false })
    })
    render(<CartSummaryPanel />)
    expect(screen.getAllByText('$248').length).toBeGreaterThan(0)
  })
})
