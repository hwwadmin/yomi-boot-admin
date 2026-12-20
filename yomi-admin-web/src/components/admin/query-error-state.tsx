import { AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface QueryErrorStateProps {
  onRetry: () => void
  retrying?: boolean
  embedded?: boolean
  className?: string
}

export function QueryErrorState({
  onRetry,
  retrying = false,
  embedded = false,
  className,
}: QueryErrorStateProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        embedded
          ? 'px-0 py-8'
          : 'rounded-2xl border border-border bg-surface px-6 py-12 shadow-card',
        className,
      )}
    >
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-danger-soft text-danger">
        <AlertCircle className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-fg">{t('common.loadFailed')}</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{t('common.loadFailedHint')}</p>
      <Button variant="secondary" size="sm" className="mt-4" loading={retrying} onClick={onRetry}>
        {t('common.action.retry')}
      </Button>
    </div>
  )
}
