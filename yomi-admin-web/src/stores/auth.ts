import { create } from 'zustand'

import type { IdentityView } from '@/api/types'

export type UserInfo = IdentityView

export const TOKEN_STORAGE_KEY = 'yomi:token'

function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function writeToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
    else localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // 无法持久化时仅保留内存态
  }
}

interface AuthState {
  token: string
  userInfo: UserInfo | null
  /** 登录成功后写入 token 与用户信息 */
  setSession: (token: string, userInfo: UserInfo) => void
  /** 仅更新当前用户信息（资料更新 / 拉取 profile） */
  setUserInfo: (userInfo: UserInfo) => void
  /** 清空登录态 */
  reset: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: readToken(),
  userInfo: null,
  setSession(token, userInfo) {
    writeToken(token)
    set({ token, userInfo })
  },
  setUserInfo(userInfo) {
    set({ userInfo })
  },
  reset() {
    writeToken('')
    set({ token: '', userInfo: null })
  },
}))

/** 供非 React 模块（请求层）读取当前 token */
export function getAuthToken(): string {
  return useAuthStore.getState().token
}
