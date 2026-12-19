import type { ReactNode } from 'react'

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { backdropClass } from './styles'

const widthClass = {
  md: 'max-w-lg',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
  '2xl': 'max-w-3xl',
}

export type DrawerSize = keyof typeof widthClass

export interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: DrawerSize
  className?: string
  disablePointerDismissal?: boolean
}

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'lg',
  className,
  disablePointerDismissal = true,
}: DrawerProps) {
  const { t } = useTranslation()

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={onOpenChange}
      disablePointerDismissal={disablePointerDismissal}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className={backdropClass} />
        <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex justify-end">
          <DialogPrimitive.Popup
            className={cn(
              'relative flex h-full w-full flex-col border-l border-border bg-surface text-fg shadow-dialog transition duration-200 ease-out outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full',
              widthClass[size],
              className,
            )}
          >
            <div className="shrink-0 border-b border-border px-6 py-4 pr-12">
              <DialogPrimitive.Title className="text-base font-semibold text-fg">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-sm text-fg-muted">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && (
              <div className="flex shrink-0 justify-end gap-2 border-t border-border px-6 py-4">
                {footer}
              </div>
            )}
            <DialogPrimitive.Close
              aria-label={t('common.action.close')}
              className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
