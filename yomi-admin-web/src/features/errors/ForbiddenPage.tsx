import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'

export function ForbiddenPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
      <div className="text-7xl font-semibold tracking-tight text-fg-subtle">403</div>
      <p className="text-sm text-fg-muted">{t('errorPage.forbidden.message')}</p>
      <Button
        variant="primary"
        className="mt-2"
        onClick={() => navigate('/dashboard', { replace: true })}
      >
        {t('errorPage.forbidden.backHome')}
      </Button>
    </div>
  )
}
