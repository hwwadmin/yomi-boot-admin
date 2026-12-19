import { useEffect } from 'react'

import { useTranslation } from 'react-i18next'
import { Outlet, useLocation } from 'react-router'

import { FullPageLoading } from '@/components/admin/full-page-loading'
import { findRouteTitleKey } from '@/lib/permissions'
import { appRouteTree } from '@/routes/route-meta'

export function RootLayout() {
  const location = useLocation()
  const { i18n } = useTranslation()
  const titleKey =
    findRouteTitleKey(appRouteTree, location.pathname) ??
    (location.pathname === '/design' && import.meta.env.DEV
      ? 'menu.design'
      : location.pathname === '/'
        ? undefined
        : 'menu.notFound')
  const pageTitle = titleKey ? i18n.t(titleKey) : undefined

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · Yomi Admin` : 'Yomi Admin'
  }, [pageTitle])

  return <Outlet />
}

export function RouteHydrateFallback() {
  return <FullPageLoading />
}
