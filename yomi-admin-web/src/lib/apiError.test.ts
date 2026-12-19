import { describe, expect, it, vi } from 'vitest'

import { reportApiError, resolveApiErrorMessage } from '@/app/error-reporter'
import i18n from '@/i18n'
import { toast } from '@/lib/toast'
import {
  ApiError,
  bizApiError,
  httpApiError,
  invalidResponseError,
  networkApiError,
  timeoutApiError,
} from '@/lib/apiError'

describe('apiError', () => {
  it('resolves known business codes and falls back to unknown', async () => {
    await i18n.changeLanguage('zh-CN')
    expect(resolveApiErrorMessage(bizApiError('ADMIN_USER_NOT_FOUND', 'raw'))).toBe('用户不存在')
    expect(resolveApiErrorMessage(bizApiError('UNKNOWN_CODE', 'raw'))).toBe('操作失败，请稍后重试')
  })

  it('resolves http, timeout, network and invalid response errors', async () => {
    await i18n.changeLanguage('zh-CN')
    expect(resolveApiErrorMessage(httpApiError(404, 'not found'))).toBe('请求的资源不存在')
    expect(resolveApiErrorMessage(httpApiError(418, 'teapot'))).toBe('请求失败，请检查后重试')
    expect(resolveApiErrorMessage(httpApiError(503, 'down'))).toBe('服务暂时不可用，请稍后重试')
    expect(resolveApiErrorMessage(timeoutApiError())).toBe('请求超时，请稍后重试')
    expect(resolveApiErrorMessage(networkApiError('offline'))).toBe(
      '网络连接异常，请检查网络后重试',
    )
    expect(resolveApiErrorMessage(invalidResponseError())).toBe('服务返回异常，请稍后重试')
  })

  it('keeps error metadata', () => {
    const error = new ApiError({
      code: 'TOKEN_REQUIRED',
      msg: 'missing',
      kind: 'biz',
      httpStatus: 200,
      method: 'GET',
      url: '/auth/profile',
    })
    expect(error.code).toBe('TOKEN_REQUIRED')
    expect(error.msg).toBe('missing')
    expect(error.method).toBe('GET')
    expect(error.url).toBe('/auth/profile')
  })

  it('uses english messages after language switch', async () => {
    await i18n.changeLanguage('en-US')
    expect(resolveApiErrorMessage(bizApiError('ADMIN_USER_NOT_FOUND', 'raw'))).toBe(
      'User not found',
    )
  })

  it('skips toast reporting for silent api errors', () => {
    const errorSpy = vi.spyOn(toast, 'error').mockReturnValue({} as never)
    reportApiError(bizApiError('SILENT_TEST_CODE', 'raw', { silent: true }))
    expect(errorSpy).not.toHaveBeenCalled()

    reportApiError(bizApiError('VISIBLE_TEST_CODE', 'raw'))
    expect(errorSpy).toHaveBeenCalledTimes(1)
    errorSpy.mockRestore()
  })
})
