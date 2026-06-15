'use client'

import React, { type ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const overlayStyles =
  'fixed inset-0 z-50 bg-ink-900/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0'

const contentStyles = cva(
  'fixed z-50 flex h-full flex-col gap-0 border-stone-200 bg-paper-50 shadow-xl transition-transform duration-300 ease-out',
  {
    variants: {
      side: {
        left: 'inset-y-0 left-0 border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left',
        right: 'inset-y-0 right-0 border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right',
      },
      size: {
        sm: 'w-72 max-w-[calc(100vw-2rem)]',
        md: 'w-96 max-w-[calc(100vw-2rem)]',
        lg: 'w-[28rem] max-w-[calc(100vw-2rem)]',
        xl: 'w-[32rem] max-w-[calc(100vw-2rem)]',
        '2xl': 'w-[40rem] max-w-[calc(100vw-2rem)]',
        full: 'w-full max-w-full',
      },
    },
    defaultVariants: { side: 'right', size: 'md' },
  },
)

export interface DrawerProps
  extends Omit<DialogPrimitive.DialogProps, 'onOpenChange'>,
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
  bodyClassName?: string
}

export function Drawer({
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
  side = 'right',
  size = 'md',
  contentClassName,
  overlayClassName,
  bodyClassName,
  ...rest
}: DrawerProps) {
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
          className={cn(contentStyles({ side, size }), contentClassName)}
        >
          {hideHeader ? null : (
            <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-6 py-4">
              <div className="flex flex-col gap-1">
                {title ? (
                  <DialogPrimitive.Title className="font-serif text-lg text-ink-900">
                    {title}
                  </DialogPrimitive.Title>
                ) : null}
                {description ? (
                  <DialogPrimitive.Description className="text-sm text-ink-500">
                    {description}
                  </DialogPrimitive.Description>
                ) : null}
              </div>
              {showCloseButton ? (
                <DialogPrimitive.Close
                  className="rounded-sm p-1 text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              ) : null}
            </div>
          )}
          <div className={cn('flex-1 overflow-y-auto px-6 py-4', bodyClassName)}>{children}</div>
          {hideFooter ? null : footer ? (
            <div className="border-t border-stone-200 px-6 py-4">{footer}</div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export const DrawerTrigger = DialogPrimitive.Trigger
export const DrawerClose = DialogPrimitive.Close
