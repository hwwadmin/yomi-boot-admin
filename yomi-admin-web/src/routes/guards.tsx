import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'

import { PermissionsProvider, usePermissionModel } from '@/app/permissions'
import { FullPageLoading } from '@/components/admin/full-page-loading'
import { Button } from '@/components/ui/button'
import { useProfile } from '@/features/auth'
import { AdminLayout } from '@/layouts/AdminLayout'
import { useAuthStore } from '@/stores/auth'

export function AuthGuard() {
  const { t } = useTranslation()
  const location = useLocation()
  const token = useAuthStore((state) => state.token)
  const resetAuth = useAuthStore((state) => state.reset)
  const profileQuery = useProfile()
  const permissions = usePermissionModel(profileQuery.data)

  if (!token) {
    const fullPath = `${location.pathname}${location.search}`
    const redirect = location.pathname === '/' && !location.search ? undefined : fullPath
    return (
      <Navigate
        to={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'}
        replace
      />
    )
  }

  if (profileQuery.isPending) return <FullPageLoading />

  if (profileQuery.isError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
        <p className="text-sm text-fg-muted">{t('auth.profileLoadFailed')}</p>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => void profileQuery.refetch()}>
            {t('common.action.retry')}
          </Button>
          <Button variant="ghost" onClick={resetAuth}>
            {t('layout.menu.logout')}
          </Button>
        </div>
      </div>
    )
  }

  if (location.pathname !== '/' && !permissions.canAccess(location.pathname)) {
    return <Navigate to="/403" replace />
  }

  return (
    <PermissionsProvider value={permissions}>
      <AdminLayout />
    </PermissionsProvider>
  )
}
