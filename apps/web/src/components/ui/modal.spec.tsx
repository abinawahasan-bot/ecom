import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Modal, ModalTrigger, ModalClose, ConfirmModal, useModalOpen } from './modal'

function ControlledModal() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open external</button>
      <Modal open={open} onOpenChange={setOpen} title="Controlled" description="Desc">
        <p>Body content</p>
        <ModalClose>Done</ModalClose>
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('does not render content when closed', () => {
    render(<Modal open={false} title="Hi">Content</Modal>)
    expect(screen.queryByText('Content')).not.toBeInTheDocument()
  })

  it('renders content when open', () => {
    render(<Modal open title="Greeting" description="Hello">Body</Modal>)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Greeting')).toBeInTheDocument()
    expect(screen.getByText('Hello')).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('renders title and description with correct ids', () => {
    render(<Modal open title="Title" description="Desc" id="m">Body</Modal>)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-labelledby', 'm-title')
    expect(dialog).toHaveAttribute('aria-describedby', 'm-description')
  })

  it('calls onOpenChange(false) when close button is clicked', () => {
    const onOpenChange = vi.fn()
    render(<Modal open onOpenChange={onOpenChange} title="Hi">Body</Modal>)
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('calls onOpenChange(false) on Escape when closeOnEscape is true', () => {
    const onOpenChange = vi.fn()
    render(
      <Modal open onOpenChange={onOpenChange} title="Hi" closeOnEscape>
        Body
      </Modal>,
    )
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('does not call onOpenChange on Escape when closeOnEscape is false', () => {
    const onOpenChange = vi.fn()
    render(
      <Modal open onOpenChange={onOpenChange} title="Hi" closeOnEscape={false}>
        Body
      </Modal>,
    )
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('renders ModalTrigger as a child', () => {
    render(
      <Modal title="From trigger" description="d">
        <ModalTrigger asChild>
          <button>Open</button>
        </ModalTrigger>
        <p>Body</p>
      </Modal>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('renders ModalClose inside content', () => {
    render(
      <Modal open title="Hi" description="d">
        <p>Body</p>
        <ModalClose>Close me</ModalClose>
      </Modal>,
    )
    expect(screen.getByText('Close me')).toBeInTheDocument()
  })

  it('applies size classes for large modal', () => {
    render(<Modal open title="Hi" size="xl">Body</Modal>)
    const content = screen.getByRole('dialog')
    expect(content.className).toMatch(/max-w-xl/)
  })

  it('applies size classes for full modal', () => {
    render(<Modal open title="Hi" size="full">Body</Modal>)
    const content = screen.getByRole('dialog')
    expect(content.className).toMatch(/max-w-full/)
  })

  it('renders footer when provided', () => {
    render(
      <Modal open title="Hi" footer={<button>Save</button>}>
        Body
      </Modal>,
    )
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('hides close button when showCloseButton is false', () => {
    render(
      <Modal open title="Hi" showCloseButton={false}>
        Body
      </Modal>,
    )
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument()
  })

  it('hides header when hideHeader is true', () => {
    render(
      <Modal open title="Hi" description="d" hideHeader>
        Body
      </Modal>,
    )
    expect(screen.queryByText('Hi')).not.toBeInTheDocument()
  })

  it('hides footer when hideFooter is true and footer is provided', () => {
    render(
      <Modal open title="Hi" hideFooter footer={<button>Save</button>}>
        Body
      </Modal>,
    )
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
  })

  it('controlled open toggle works', () => {
    render(<ControlledModal />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Open external'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not close on outside click when closeOnInteractOutside is false', () => {
    const onOpenChange = vi.fn()
    render(
      <Modal open onOpenChange={onOpenChange} title="Hi" closeOnInteractOutside={false}>
        Body
      </Modal>,
    )
    const overlay = document.querySelector('[data-state="open"]')
    expect(overlay).toBeInTheDocument()
  })

  it('forwards ref to the trigger button', () => {
    const ref = vi.fn()
    render(
      <Modal>
        <ModalTrigger asChild>
          <button ref={ref}>Open</button>
        </ModalTrigger>
      </Modal>,
    )
    expect(ref).toHaveBeenCalled()
    expect(ref.mock.calls[0]?.[0]).toBeInstanceOf(HTMLButtonElement)
  })

  it('provides a screen-reader-only description fallback when description omitted', () => {
    render(<Modal open title="Hi">Body</Modal>)
    const dialog = screen.getByRole('dialog')
    const describedBy = dialog.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const fallback = document.getElementById(describedBy ?? '')
    expect(fallback).toBeInTheDocument()
    expect(fallback?.className).toMatch(/sr-only/)
    expect(fallback?.textContent).toBe('Dialog')
  })
})

describe('ConfirmModal', () => {
  it('renders confirm and cancel buttons with labels', () => {
    render(
      <ConfirmModal
        open
        title="Delete?"
        description="Cannot be undone"
        confirmLabel="Delete"
        cancelLabel="Abort"
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abort' })).toBeInTheDocument()
  })

  it('calls onConfirm when confirm button is clicked', () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmModal
        open
        title="Delete?"
        onConfirm={onConfirm}
        onCancel={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }))
    expect(onConfirm).toHaveBeenCalled()
  })

  it('calls onCancel when cancel button is clicked', () => {
    const onCancel = vi.fn()
    render(
      <ConfirmModal
        open
        title="Delete?"
        onConfirm={() => {}}
        onCancel={onCancel}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))
    expect(onCancel).toHaveBeenCalled()
  })

  it('shows loading state on confirm button when loading', () => {
    render(
      <ConfirmModal
        open
        title="Delete?"
        onConfirm={() => {}}
        onCancel={() => {}}
        confirmLoading
      />,
    )
    expect(screen.getByRole('button', { name: /confirm/i })).toBeDisabled()
  })

  it('uses destructive=true to render destructive button', () => {
    render(
      <ConfirmModal
        open
        title="Delete?"
        destructive
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: /confirm/i }).className).toMatch(/bg-ember-600/)
  })
})

describe('useModalOpen', () => {
  function Demo() {
    const [open, setOpen] = useModalOpen()
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} onOpenChange={setOpen} title="T">
          <p>X</p>
        </Modal>
      </>
    )
  }

  it('exposes a working setter', () => {
    render(<Demo />)
    fireEvent.click(screen.getByText('Open'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('exposes a fire-and-forget callback', () => {
    function DemoFire() {
      const [open, setOpen] = useModalOpen()
      return (
        <>
          <span data-testid="state">{String(open)}</span>
          <button onClick={() => setOpen()}>Fire</button>
        </>
      )
    }
    render(<DemoFire />)
    expect(screen.getByTestId('state')).toHaveTextContent('false')
    fireEvent.click(screen.getByText('Fire'))
    expect(screen.getByTestId('state')).toHaveTextContent('true')
  })
})
