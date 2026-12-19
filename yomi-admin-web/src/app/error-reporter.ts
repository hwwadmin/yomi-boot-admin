import i18n from '@/i18n'
import { ApiError, SESSION_EXPIRED_CODES } from '@/lib/apiError'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError'
}

function isSessionExpiryError(error: ApiError) {
  return error.httpStatus === 401 || (error.kind === 'biz' && SESSION_EXPIRED_CODES.has(error.code))
}

/** 按 code 取当前语言文案；未知 code 只给通用提示 */
export function resolveApiErrorMessage(error: ApiError): string {
  const keyExists = (key: string) => i18n.exists(key)

  if (error.kind === 'biz') {
    const key = `errors.codes.${error.code}`
    return keyExists(key) ? i18n.t(key) : i18n.t('errors.unknown')
  }

  if (error.kind === 'http' && error.httpStatus) {
    const statusKey = `errors.http.${error.httpStatus}`
    if (keyExists(statusKey)) return i18n.t(statusKey)
    if (error.httpStatus >= 500) return i18n.t('errors.http.server')
    if (error.httpStatus >= 400) return i18n.t('errors.http.client')
    return i18n.t('errors.unknown')
  }

  if (error.kind === 'timeout') return i18n.t('errors.network.timeout')
  if (error.kind === 'network') return i18n.t('errors.network.offline')
  if (error.kind === 'invalid-response') return i18n.t('errors.invalidResponse')
  return i18n.t('errors.unknown')
}

const TOAST_DEDUPE_WINDOW_MS = 1500
let lastToast = { code: '', at: 0 }

/**
 * 失败统一出口：msg 永远只写 console；界面文案只由 code 决定。
 * 同一 code 在短窗口内只弹一次，避免并发请求失败刷屏。
 */
export function reportApiError(error: unknown, options: { silent?: boolean } = {}) {
  if (!(error instanceof ApiError)) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    if (isAbortError(error)) return
    console.error('[api] unexpected error', error)
    return
  }

  console.warn('[api] request failed', {
    code: error.code,
    msg: error.msg,
    method: error.method,
    url: error.url,
    status: error.httpStatus,
  })

  const expired = isSessionExpiryError(error) && useAuthStore.getState().expireSession()
  if (expired) return

  if (options.silent || error.silent) return

  const now = Date.now()
  if (error.code === lastToast.code && now - lastToast.at < TOAST_DEDUPE_WINDOW_MS) return

  lastToast = { code: error.code, at: now }
  toast.error(resolveApiErrorMessage(error))
}
