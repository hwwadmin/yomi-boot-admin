import { create } from 'zustand'

export type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'yomi:theme'
const SIDEBAR_STORAGE_KEY = 'yomi:sidebar-collapsed'

function resolveInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // 忽略存储异常
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // 忽略存储异常
  }
}

interface AppState {
  theme: Theme
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: resolveInitialTheme(),
  sidebarCollapsed: readSidebarCollapsed(),
  mobileNavOpen: false,
  setTheme(theme) {
    applyTheme(theme)
    set({ theme })
  },
  toggleTheme() {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    set({ theme: next })
  },
  toggleSidebar() {
    const next = !get().sidebarCollapsed
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
    } catch {
      // 忽略存储异常
    }
    set({ sidebarCollapsed: next })
  },
  setMobileNavOpen(open) {
    set({ mobileNavOpen: open })
  },
}))
