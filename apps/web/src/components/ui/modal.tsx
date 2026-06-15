'use client'

import React, { useEffect, useState, type ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const overlayStyles =
  'fixed inset-0 z-50 bg-ink-900/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0'

const contentStyles = cva(
  'fixed left-1/2 top-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 gap-4 rounded-sm border border-stone-200 bg-paper-50 p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-top-[48%] sm:w-full',
  {
    variants: {
      size: {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        full: 'max-w-full max-h-[calc(100vh-2rem)]',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

export interface ModalProps
  extends Omit<DialogPrimitive.DialogProps, 'onOpenChange' | 'id'>,
    VariantProps<typeof contentStyles> {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: ReactNode
  children?: ReactNode
  title?: ReactNode
  description?: ReactNode
  showCloseButton?: boolean
  closeOnEscape?: boolean
  closeOnInteractOutside?: boolean
  hideHeader?: boolean
  hideFooter?: boolean
  footer?: ReactNode
  contentClassName?: string
  overlayClassName?: string
  initialFocusRef?: React.RefObject<HTMLElement>
  id?: string
}

export function Modal({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  children,
  title,
  description,
  showCloseButton = true,
  closeOnEscape = true,
  closeOnInteractOutside = true,
  hideHeader = false,
  hideFooter = false,
  footer,
  size = 'md',
  contentClassName,
  overlayClassName,
  initialFocusRef,
  id: idProp,
  ...rest
}: ModalProps) {
  const reactId = React.useId()
  const modalId = idProp ?? reactId
  return (
    <DialogPrimitive.Root
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange } : {})}
      {...rest}
    >
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      {React.Children.toArray(children).map(child => {
        if (React.isValidElement(child) && child.type === DialogPrimitive.Trigger) {
          return child
        }
        return null
      })}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={cn(overlayStyles, overlayClassName)} />
        <DialogPrimitive.Content
          onEscapeKeyDown={e => {
            if (!closeOnEscape) e.preventDefault()
          }}
          onPointerDownOutside={e => {
            if (!closeOnInteractOutside) e.preventDefault()
          }}
          onInteractOutside={e => {
            if (!closeOnInteractOutside) e.preventDefault()
          }}
          onOpenAutoFocus={event => {
            if (initialFocusRef?.current) {
              event.preventDefault()
              initialFocusRef.current.focus()
            }
          }}
          className={cn(contentStyles({ size }), contentClassName)}
          aria-labelledby={title ? `${modalId}-title` : undefined}
          aria-describedby={description ? `${modalId}-description` : `${modalId}-sr-description`}
        >
          {hideHeader ? null : (
            <div className="flex flex-col gap-1.5 text-left">
              {title ? (
                <DialogPrimitive.Title id={`${modalId}-title`} className="font-serif text-xl text-ink-900">
                  {title}
                </DialogPrimitive.Title>
              ) : null}
              {description ? (
                <DialogPrimitive.Description id={`${modalId}-description`} className="text-sm text-ink-500">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description id={`${modalId}-sr-description`} className="sr-only">
                  Dialog
                </DialogPrimitive.Description>
              )}
            </div>
          )}
          <div className="overflow-y-auto">{children}</div>
          {hideFooter ? null : footer ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2">{footer}</div>
          ) : null}
          {showCloseButton ? (
            <DialogPrimitive.Close
              className="absolute right-4 top-4 rounded-sm p-1 text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:pointer-events-none"
              aria-label="Close"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export interface ModalTriggerProps extends DialogPrimitive.DialogTriggerProps {}
export const ModalTrigger = DialogPrimitive.Trigger
export const ModalClose = DialogPrimitive.Close

export interface ConfirmModalProps extends Omit<ModalProps, 'children'> {
  body?: ReactNode
  confirmText?: string
  cancelText?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm?: () => void
  onCancel?: () => void
  confirmLoading?: boolean
}

export function ConfirmModal({
  body,
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
  confirmLoading,
  size = 'sm',
  ...modalProps
}: ConfirmModalProps) {
  const finalConfirm = confirmText ?? confirmLabel ?? 'Confirm'
  const finalCancel = cancelText ?? cancelLabel ?? 'Cancel'
  return (
    <Modal
      size={size}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              onCancel?.()
              modalProps.onOpenChange?.(false)
            }}
            className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-4 text-sm font-medium text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            {finalCancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.()
              if (!confirmLoading) modalProps.onOpenChange?.(false)
            }}
            disabled={confirmLoading}
            className={cn(
              'inline-flex h-11 items-center justify-center rounded-sm px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
              destructive
                ? 'bg-ember-600 text-paper-50 hover:bg-ember-700 focus-visible:ring-ember-600'
                : 'bg-ink-900 text-paper-100 hover:bg-ink-800 focus-visible:ring-ink-900',
            )}
          >
            {confirmLoading ? <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> : null}
            {finalConfirm}
          </button>
        </>
      }
      {...modalProps}
    >
      {body}
    </Modal>
  )
}

export function useModalOpen(
  initial = false,
): [boolean, (next?: boolean | ((prev: boolean) => boolean)) => void] {
  const [open, setOpen] = useState(initial)
  useEffect(() => {
    if (!open) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open])
  const isUpdaterFn = (fn: unknown): fn is (prev: boolean) => boolean => {
    if (typeof fn !== 'function') return false
    const eventLike = fn as { _reactName?: string; nativeEvent?: unknown }
    return !eventLike._reactName && !eventLike.nativeEvent
  }
  const set = (next?: boolean | ((prev: boolean) => boolean)) => {
    if (next === undefined) {
      setOpen(prev => !prev)
      return
    }
    if (isUpdaterFn(next)) {
      setOpen(next)
      return
    }
    setOpen(prev => !prev)
  }
  return [open, set]
}
