import { AlertDialog } from '@base-ui/react/alert-dialog'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { backdropClass } from '@/components/ui/styles'
import { cn } from '@/lib/utils'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  tone?: 'default' | 'danger'
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

interface PendingConfirm {
  options: ConfirmOptions
  resolve: (value: boolean) => void
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const [open, setOpen] = useState(false)
  const settledRef = useRef(false)
  const pendingRef = useRef<PendingConfirm | null>(null)

  const confirm = useCallback<ConfirmFn>((options) => {
    pendingRef.current?.resolve(false)
    return new Promise<boolean>((resolve) => {
      settledRef.current = false
      const next = { options, resolve }
      pendingRef.current = next
      setPending(next)
      setOpen(true)
    })
  }, [])

  const finish = useCallback((result: boolean) => {
    if (settledRef.current) return
    settledRef.current = true
    const current = pendingRef.current
    pendingRef.current = null
    current?.resolve(result)
    setOpen(false)
  }, [])

  const tone = pending?.options.tone ?? 'default'

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) finish(false)
        }}
        onOpenChangeComplete={(nextOpen) => {
          if (!nextOpen && !pendingRef.current) setPending(null)
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className={backdropClass} />
          <AlertDialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <AlertDialog.Popup className="relative flex w-full max-w-dialog flex-col rounded-dialog border border-border bg-surface text-fg shadow-dialog transition duration-150 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <div className="px-7 py-6">
                <AlertDialog.Title className="text-dialog font-heading text-fg">
                  {pending?.options.title ?? t('common.confirmTitle')}
                </AlertDialog.Title>
                <AlertDialog.Description className="mt-1.5 text-sm leading-6 text-fg-muted">
                  {pending?.options.message ?? ''}
                </AlertDialog.Description>
              </div>
              <div className="flex flex-wrap justify-end gap-3 rounded-b-dialog border-t border-border bg-surface-muted px-6 py-4">
                <Button variant="secondary" onClick={() => finish(false)}>
                  {pending?.options.cancelText ?? t('common.action.cancel')}
                </Button>
                <Button
                  variant={tone === 'danger' ? 'danger' : 'primary'}
                  onClick={() => finish(true)}
                  className={cn(tone === 'danger' && 'min-w-16')}
                >
                  {pending?.options.confirmText ?? t('common.action.confirm')}
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFn {
  const context = useContext(ConfirmContext)
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider')
  return context
}
