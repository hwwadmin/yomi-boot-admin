import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { ErrorPage } from './error-page'

export function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <ErrorPage
      code="404"
      message={t('errorPage.notFound.message')}
      actionLabel={t('errorPage.notFound.backHome')}
      onAction={() => navigate('/', { replace: true })}
    />
  )
}
