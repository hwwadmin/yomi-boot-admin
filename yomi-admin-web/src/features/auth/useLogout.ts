import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useConfirm } from '@/components/admin/confirm-provider'
import { logout } from '@/features/auth/api'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

/** 退出登录：确认后调用退出接口，无论接口结果如何都清理本地会话 */
export function useLogout() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const resetAuth = useAuthStore((state) => state.reset)

  return useCallback(async () => {
    const confirmed = await confirm({
      title: t('layout.logout.confirmTitle'),
      message: t('layout.logout.confirmMessage'),
      confirmText: t('layout.logout.confirmButton'),
    })
    if (!confirmed) return
    try {
      await logout()
    } catch {
      // 退出接口失败不阻塞本地登出
    }
    resetAuth()
    toast.success(t('layout.logout.success'))
    navigate('/login', { replace: true })
  }, [confirm, navigate, resetAuth, t])
}
