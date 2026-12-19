import type { ReactNode } from 'react'

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { backdropClass } from './styles'

const widthClass = {
  sm: 'max-w-sm',
  md: 'max-w-dialog',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-detail',
  '4xl': 'max-w-4xl',
}

export type DialogSize = keyof typeof widthClass

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: DialogSize
  className?: string
  disablePointerDismissal?: boolean
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
  disablePointerDismissal = true,
}: DialogProps) {
  const { t } = useTranslation()

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={onOpenChange}
      disablePointerDismissal={disablePointerDismissal}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className={backdropClass} />
        <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <DialogPrimitive.Popup
            className={cn(
              'relative flex w-full flex-col rounded-dialog border border-border bg-surface text-fg shadow-dialog transition duration-150 ease-out outline-none data-starting-style:scale-95 data-starting-style:opacity-0',
              size === '3xl' ? 'detail-dialog' : 'max-h-full',
              widthClass[size],
              className,
            )}
          >
            <div className="shrink-0 pt-6 pr-14 pb-5 pl-5 sm:pl-7">
              <DialogPrimitive.Title className="text-dialog font-heading text-fg">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-sm text-fg-muted">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-7">{children}</div>
            {footer && (
              <div className="flex shrink-0 flex-wrap justify-end gap-3 rounded-b-dialog border-t border-border bg-surface-muted px-5 py-4.25 sm:px-6.5 [&>button]:h-9.5 [&>button]:min-w-20.5">
                {footer}
              </div>
            )}
            <DialogPrimitive.Close
              aria-label={t('common.action.close')}
              className="absolute top-5.5 right-5.5 flex size-7 items-center justify-center rounded-lg bg-surface-muted text-fg-subtle transition-colors hover:bg-border hover:text-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
