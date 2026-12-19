import i18n from '@/i18n'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

/**
 * 清理登录态；跳转登录页由 AuthGuard 监听 token 变化完成。
 * 并发请求同时失效时只有第一请求会提示一次。
 */
export function expireSession() {
  const store = useAuthStore.getState()
  const hadToken = Boolean(store.token)
  store.reset()

  if (!hadToken) return
  toast.error(i18n.t('errors.sessionExpired'))
}
