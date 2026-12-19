import type { ReactNode } from 'react'

import { RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Tooltip } from '@/components/ui/tooltip'

export interface ListToolbarProps {
  children: ReactNode
  actions?: ReactNode
  onReset?: () => void
}

export function ListToolbar({ children, actions, onReset }: ListToolbarProps) {
  const { t } = useTranslation()

  return (
    <div className="list-toolbar mb-4.5 flex flex-wrap items-center gap-2.5 rounded-panel border border-border bg-surface p-4 shadow-card sm:gap-3.5 sm:px-5.25 sm:py-4.5 [&>*]:max-w-full">
      {children}
      {onReset && (
        <Tooltip content={t('common.action.reset')}>
          <button
            type="button"
            aria-label={t('common.action.reset')}
            onClick={onReset}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-control border border-input-border text-fg-muted transition-colors hover:bg-surface-muted hover:text-primary-text"
          >
            <RotateCcw className="size-4.25" aria-hidden="true" />
          </button>
        </Tooltip>
      )}
      {actions && <div className="ml-auto flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
