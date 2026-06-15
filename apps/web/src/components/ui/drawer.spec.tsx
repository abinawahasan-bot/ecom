import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Drawer, DrawerTrigger, DrawerClose } from './drawer'

function ControlledDrawer() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open external</button>
      <Drawer open={open} onOpenChange={setOpen} title="Cart" description="Your items">
        <p>Body</p>
      </Drawer>
    </>
  )
}

describe('Drawer', () => {
  it('does not render content when closed', () => {
    render(<Drawer open={false} title="Hi">Body</Drawer>)
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('renders content when open', () => {
    render(<Drawer open title="Cart" description="Items">Body content</Drawer>)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Cart')).toBeInTheDocument()
    expect(screen.getByText('Items')).toBeInTheDocument()
    expect(screen.getByText('Body content')).toBeInTheDocument()
  })

  it('renders DrawerTrigger as a child', () => {
    render(
      <Drawer title="Cart" description="Items">
        <DrawerTrigger asChild>
          <button>Open</button>
        </DrawerTrigger>
        <p>Body</p>
      </Drawer>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('calls onOpenChange(false) on Escape when closeOnEscape is true', () => {
    const onOpenChange = vi.fn()
    render(
      <Drawer open onOpenChange={onOpenChange} title="Hi" closeOnEscape>
        Body
      </Drawer>,
    )
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('does not call onOpenChange on Escape when closeOnEscape is false', () => {
    const onOpenChange = vi.fn()
    render(
      <Drawer open onOpenChange={onOpenChange} title="Hi" closeOnEscape={false}>
        Body
      </Drawer>,
    )
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('calls onOpenChange(false) on close button click', () => {
    const onOpenChange = vi.fn()
    render(
      <Drawer open onOpenChange={onOpenChange} title="Hi">
        Body
      </Drawer>,
    )
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('renders DrawerClose inside content', () => {
    render(
      <Drawer open title="Hi" description="d">
        <DrawerClose>Close me</DrawerClose>
      </Drawer>,
    )
    expect(screen.getByText('Close me')).toBeInTheDocument()
  })

  it('renders footer when provided', () => {
    render(
      <Drawer open title="Hi" footer={<button>Checkout</button>}>
        Body
      </Drawer>,
    )
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeInTheDocument()
  })

  it('applies side=right classes', () => {
    render(
      <Drawer open title="Hi" side="right">
        Body
      </Drawer>,
    )
    const content = screen.getByRole('dialog')
    expect(content.className).toMatch(/right-0/)
  })

  it('applies side=left classes', () => {
    render(
      <Drawer open title="Hi" side="left">
        Body
      </Drawer>,
    )
    const content = screen.getByRole('dialog')
    expect(content.className).toMatch(/left-0/)
  })

  it('applies size=sm classes', () => {
    render(
      <Drawer open title="Hi" size="sm">
        Body
      </Drawer>,
    )
    expect(screen.getByRole('dialog').className).toMatch(/w-72/)
  })

  it('applies size=full classes', () => {
    render(
      <Drawer open title="Hi" size="full">
        Body
      </Drawer>,
    )
    expect(screen.getByRole('dialog').className).toMatch(/w-full/)
  })

  it('controlled open toggle works', () => {
    render(<ControlledDrawer />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Open external'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('forwards ref to the trigger button', () => {
    const ref = vi.fn()
    render(
      <Drawer>
        <DrawerTrigger asChild>
          <button ref={ref}>Open</button>
        </DrawerTrigger>
      </Drawer>,
    )
    expect(ref).toHaveBeenCalled()
    expect(ref.mock.calls[0]?.[0]).toBeInstanceOf(HTMLButtonElement)
  })
})
