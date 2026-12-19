import { useAuthStore } from '@/stores/auth'

/** 清理登录态；过期提示与跳转由应用层监听 store 完成 */
export function expireSession() {
  useAuthStore.getState().expireSession()
}
