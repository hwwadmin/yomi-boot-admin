import type { ReactNode } from 'react'

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import {
  backdropClass,
  dialogBodyClass,
  dialogDescriptionClass,
  dialogFooterClass,
  dialogHeaderClass,
  dialogPopupClass,
  dialogTitleClass,
} from './styles'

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
              dialogPopupClass,
              size === '3xl' ? 'detail-dialog' : 'max-h-full',
              widthClass[size],
              className,
            )}
          >
            <div className={cn(dialogHeaderClass, 'pr-14')}>
              <DialogPrimitive.Title className={dialogTitleClass}>{title}</DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className={dialogDescriptionClass}>
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <div className={dialogBodyClass}>{children}</div>
            {footer && <div className={dialogFooterClass}>{footer}</div>}
            <DialogPrimitive.Close
              aria-label={t('common.action.close')}
              className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
