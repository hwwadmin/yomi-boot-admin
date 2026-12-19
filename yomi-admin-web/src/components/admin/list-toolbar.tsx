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
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
      {children}
      {onReset && (
        <Tooltip content={t('common.action.reset')}>
          <button
            type="button"
            aria-label={t('common.action.reset')}
            onClick={onReset}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center text-fg-muted transition-colors hover:text-primary-text"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
        </Tooltip>
      )}
      {actions && <div className="ml-auto flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
