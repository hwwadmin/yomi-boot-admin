import { useTranslation } from 'react-i18next'

import { Spinner } from '@/components/ui/spinner'

export function FullPageLoading() {
  const { t } = useTranslation()
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-bg">
      <Spinner />
      <span className="text-sm text-fg-muted">{t('common.loading')}</span>
    </div>
  )
}
