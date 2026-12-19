import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  KeyRound,
  Languages,
  LogOut,
  Maximize,
  Menu,
  Minimize,
  Moon,
  Search,
  Sun,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useConfirm } from '@/components/admin/confirm-provider'
import { Avatar } from '@/components/ui/avatar'
import { IconButton } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip } from '@/components/ui/tooltip'
import { logout as logoutApi } from '@/features/auth/api'
import { useFullscreen } from '@/hooks/useFullscreen'
import { getLocale, setLocale } from '@/i18n'
import { toast } from '@/lib/toast'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

import { Breadcrumb } from './Breadcrumb'
import { ChangePasswordDialog } from './ChangePasswordDialog'
import { ProfileDialog } from './ProfileDialog'

export interface NavbarProps {
  onOpenCommandPalette: () => void
}

export function Navbar({ onOpenCommandPalette }: NavbarProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const confirm = useConfirm()
  const userInfo = useAuthStore((state) => state.userInfo)
  const resetAuth = useAuthStore((state) => state.reset)
  const theme = useAppStore((state) => state.theme)
  const toggleTheme = useAppStore((state) => state.toggleTheme)
  const setMobileNavOpen = useAppStore((state) => state.setMobileNavOpen)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [profileOpen, setProfileOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  const isZh = getLocale() === 'zh-CN'
  const isDark = theme === 'dark'

  function toggleLanguage() {
    setLocale(isZh ? 'en-US' : 'zh-CN')
  }

  async function handleLogout() {
    const confirmed = await confirm({
      title: t('layout.logout.confirmTitle'),
      message: t('layout.logout.confirmMessage'),
      confirmText: t('layout.logout.confirmButton'),
    })
    if (!confirmed) return
    try {
      await logoutApi()
    } catch {
      // 退出接口失败不阻塞本地登出
    }
    resetAuth()
    queryClient.clear()
    toast.success(t('layout.logout.success'))
    navigate('/login', { replace: true })
  }

  const themeLabel = t(isDark ? 'layout.theme.toLight' : 'layout.theme.toDark')
  const fullscreenLabel = t(isFullscreen ? 'layout.fullscreen.exit' : 'layout.fullscreen.enter')

  return (
    <div className="flex flex-1 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton
          className="md:hidden"
          aria-label={t('layout.sidebar.open')}
          onClick={() => setMobileNavOpen(true)}
        >
          <Menu className="size-4" aria-hidden="true" />
        </IconButton>
        <Breadcrumb />
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <Tooltip content={t('layout.commandPalette.label')}>
          <IconButton aria-label={t('layout.commandPalette.label')} onClick={onOpenCommandPalette}>
            <Search className="size-4" aria-hidden="true" />
          </IconButton>
        </Tooltip>

        <Tooltip content={t('layout.language.switch')}>
          <IconButton aria-label={t('layout.language.switch')} onClick={toggleLanguage}>
            <Languages className="size-4" aria-hidden="true" />
          </IconButton>
        </Tooltip>

        <Tooltip content={themeLabel}>
          <IconButton aria-label={themeLabel} onClick={toggleTheme}>
            {isDark ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </IconButton>
        </Tooltip>

        <Tooltip content={fullscreenLabel}>
          <IconButton aria-label={fullscreenLabel} onClick={() => void toggleFullscreen()}>
            {isFullscreen ? (
              <Minimize className="size-4" aria-hidden="true" />
            ) : (
              <Maximize className="size-4" aria-hidden="true" />
            )}
          </IconButton>
        </Tooltip>

        <span className="mx-1 hidden h-5 w-px bg-border sm:inline-block" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('layout.user.menu')}
            className="flex h-10 items-center gap-1.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-surface-muted data-popup-open:bg-surface-muted"
          >
            <Avatar
              name={userInfo?.nickname || userInfo?.username}
              size="md"
              className="size-9 text-sm"
            />
            <span className="sr-only">{userInfo?.nickname || t('layout.user.fallbackName')}</span>
            <span className="text-fg-subtle" aria-hidden="true">
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3 4.5 3 3 3-3" />
              </svg>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <div className="px-2.5 py-2">
              <div className="truncate text-sm font-medium text-fg">
                {userInfo?.nickname || t('layout.user.fallbackName')}
              </div>
              <div className="truncate text-xs text-fg-subtle">@{userInfo?.username ?? '-'}</div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={<UserRound className="size-4 text-fg-muted" aria-hidden="true" />}
              onClick={() => setProfileOpen(true)}
            >
              {t('layout.menu.profile')}
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<KeyRound className="size-4 text-fg-muted" aria-hidden="true" />}
              onClick={() => setChangePasswordOpen(true)}
            >
              {t('layout.menu.changePassword')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={<LogOut className="size-4 text-fg-muted" aria-hidden="true" />}
              onClick={() => void handleLogout()}
            >
              {t('layout.menu.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
      <ChangePasswordDialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  )
}
