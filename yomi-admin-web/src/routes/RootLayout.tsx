import { useEffect } from 'react'

import { useTranslation } from 'react-i18next'
import { Outlet, useLocation } from 'react-router'

import { Spinner } from '@/components/ui/spinner'
import { findRouteTitleKey } from '@/lib/permissions'
import { appRouteTree } from '@/routes/route-meta'

export function RootLayout() {
  const location = useLocation()
  const { t, i18n } = useTranslation()
  const titleKey =
    findRouteTitleKey(appRouteTree, location.pathname) ??
    (location.pathname === '/design' && import.meta.env.DEV
      ? 'menu.design'
      : location.pathname === '/'
        ? undefined
        : 'menu.notFound')

  useEffect(() => {
    const pageTitle = titleKey ? t(titleKey) : undefined
    document.title = pageTitle ? `${pageTitle} · Yomi Admin` : 'Yomi Admin'
    document.documentElement.lang = i18n.language
  }, [titleKey, t, i18n.language])

  return <Outlet />
}

export function RouteHydrateFallback() {
  const { t } = useTranslation()
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-bg">
      <Spinner />
      <span className="text-sm text-fg-muted">{t('common.loading')}</span>
    </div>
  )
}
