import { Toast } from '@base-ui/react/toast'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { ToastType } from '@/lib/toast'
import { cn } from '@/lib/utils'

const toastIcons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

const toastTone: Record<ToastType, string> = {
  success: 'text-success-text',
  error: 'text-danger',
  warning: 'text-warning',
  info: 'text-info',
}

function resolveType(type?: string): ToastType {
  if (type === 'success' || type === 'error' || type === 'warning' || type === 'info') return type
  return 'info'
}

export function Toaster() {
  const { t } = useTranslation()
  const { toasts } = Toast.useToastManager()

  return (
    <Toast.Portal>
      <Toast.Viewport className="ui-toast-viewport">
        {toasts.map((toast) => {
          const type = resolveType(toast.type)
          const Icon = toastIcons[type]
          return (
            <Toast.Root key={toast.id} toast={toast} className="ui-toast-root">
              <Toast.Content className="flex items-start gap-2.5 overflow-hidden rounded-xl border border-border bg-surface p-3 pr-2 text-fg shadow-popover">
                <Icon
                  className={cn('mt-0.5 size-4 shrink-0', toastTone[type])}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <Toast.Title className="text-sm font-medium text-fg" />
                  <Toast.Description className="mt-0.5 text-xs text-fg-muted" />
                </div>
                <Toast.Close
                  aria-label={t('common.action.close')}
                  className="flex size-6 shrink-0 items-center justify-center rounded text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Toast.Close>
              </Toast.Content>
            </Toast.Root>
          )
        })}
      </Toast.Viewport>
    </Toast.Portal>
  )
}
