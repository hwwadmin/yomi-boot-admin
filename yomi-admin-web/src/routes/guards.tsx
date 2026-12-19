import { useEffect, useRef, useState } from 'react'

import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'

import { Spinner } from '@/components/ui/spinner'
import { getProfile } from '@/features/auth/api'
import { usePermissions } from '@/hooks/usePermissions'
import { AdminLayout } from '@/layouts/AdminLayout'
import { useAuthStore } from '@/stores/auth'

type BootPhase = 'idle' | 'loading' | 'ready' | 'failed'

export function AuthGuard() {
  const { t } = useTranslation()
  const location = useLocation()
  const token = useAuthStore((state) => state.token)
  const userInfo = useAuthStore((state) => state.userInfo)
  const setUserInfo = useAuthStore((state) => state.setUserInfo)
  const { canAccess } = usePermissions()
  const [phase, setPhase] = useState<BootPhase>(() => (userInfo ? 'ready' : 'idle'))
  const startedRef = useRef(false)

  useEffect(() => {
    if (!token || userInfo || startedRef.current) return
    startedRef.current = true
    setPhase('loading')
    getProfile()
      .then((profile) => {
        setUserInfo(profile)
        setPhase('ready')
      })
      .catch(() => {
        setPhase(useAuthStore.getState().token ? 'failed' : 'idle')
      })
  }, [token, userInfo, setUserInfo])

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

  if (!userInfo) {
    if (phase === 'failed') return <AdminLayout />
    return (
      <div className="flex h-full items-center justify-center gap-2 bg-bg">
        <Spinner />
        <span className="text-sm text-fg-muted">{t('common.loading')}</span>
      </div>
    )
  }

  if (location.pathname !== '/' && !canAccess(location.pathname)) {
    return <Navigate to="/403" replace />
  }

  return <AdminLayout />
}
