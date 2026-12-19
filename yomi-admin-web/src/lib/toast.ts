import { Toast } from '@base-ui/react/toast'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

/** 全局唯一的 Toast 管理器，允许在 React 组件外（请求层等）触发提示 */
export const toastManager = Toast.createToastManager()

function add(type: ToastType, title: string) {
  return toastManager.add({
    title,
    type,
    priority: type === 'error' ? 'high' : 'low',
    timeout: type === 'error' ? 5000 : 3000,
  })
}

export const toast = {
  success(title: string) {
    return add('success', title)
  },
  error(title: string) {
    return add('error', title)
  },
  info(title: string) {
    return add('info', title)
  },
  warning(title: string) {
    return add('warning', title)
  },
}
