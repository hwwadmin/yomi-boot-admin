import { useEffect } from 'react'

import { useTranslation } from 'react-i18next'
import { useNavigate, useRouteError } from 'react-router'

import { ErrorPage } from './error-page'

export function RouteErrorPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const error = useRouteError()

  useEffect(() => {
    console.error('[route] render failed', error)
  }, [error])

  return (
    <ErrorPage
      code="500"
      message={t('errorPage.routeError.message')}
      actionLabel={t('errorPage.routeError.backHome')}
      onAction={() => navigate('/', { replace: true })}
    />
  )
}
