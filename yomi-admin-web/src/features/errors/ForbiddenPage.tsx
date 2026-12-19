import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { ErrorPage } from './error-page'

export function ForbiddenPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <ErrorPage
      code="403"
      message={t('errorPage.forbidden.message')}
      actionLabel={t('errorPage.forbidden.backHome')}
      onAction={() => navigate('/dashboard', { replace: true })}
    />
  )
}
