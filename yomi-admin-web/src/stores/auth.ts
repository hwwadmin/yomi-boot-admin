import { create } from 'zustand'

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
  sessionExpired: boolean
  setToken: (token: string) => void
  reset: () => void
  expireSession: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: readToken(),
  sessionExpired: false,
  setToken(token) {
    writeToken(token)
    set({ token, sessionExpired: false })
  },
  reset() {
    writeToken('')
    set({ token: '', sessionExpired: false })
  },
  expireSession() {
    if (!get().token) return false
    writeToken('')
    set({ token: '', sessionExpired: true })
    return true
  },
}))

/** 供非 React 模块（请求层）读取当前 token */
export function getAuthToken(): string {
  return useAuthStore.getState().token
}
