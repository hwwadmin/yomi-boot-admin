import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, vi } from 'vitest'

import i18n from '@/i18n'
import { setHttpAuthProvider } from '@/lib/http'
import { getAuthToken, useAuthStore } from '@/stores/auth'

setHttpAuthProvider({ getToken: getAuthToken })

beforeAll(async () => {
  await i18n.changeLanguage('zh-CN')
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  useAuthStore.getState().reset()
  void i18n.changeLanguage('zh-CN')
  vi.restoreAllMocks()
})
