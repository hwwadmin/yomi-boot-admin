import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
      <div className="text-7xl font-semibold tracking-tight text-fg-subtle">404</div>
      <p className="text-sm text-fg-muted">{t('errorPage.notFound.message')}</p>
      <Button variant="primary" className="mt-2" onClick={() => navigate('/', { replace: true })}>
        {t('errorPage.notFound.backHome')}
      </Button>
    </div>
  )
}
