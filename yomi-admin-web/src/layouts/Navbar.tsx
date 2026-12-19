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
import { ChangePasswordDialog, ProfileDialog, useLogout, useProfile } from '@/features/auth'
import { useFullscreen } from '@/hooks/useFullscreen'
import { getLocale, setLocale } from '@/i18n'
import { useAppStore } from '@/stores/app'

import { Breadcrumb } from './Breadcrumb'

export interface NavbarProps {
  onOpenCommandPalette: () => void
}

export function Navbar({ onOpenCommandPalette }: NavbarProps) {
  const { t } = useTranslation()
  const userInfo = useProfile().data
  const handleLogout = useLogout()
  const theme = useAppStore((state) => state.theme)
  const toggleTheme = useAppStore((state) => state.toggleTheme)
  const setMobileNavOpen = useAppStore((state) => state.setMobileNavOpen)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [dialog, setDialog] = useState<'profile' | 'change-password' | null>(null)

  const isZh = getLocale() === 'zh-CN'
  const isDark = theme === 'dark'

  function toggleLanguage() {
    setLocale(isZh ? 'en-US' : 'zh-CN')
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

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5 sm:[&_button>svg]:size-4.5">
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
            className="flex h-10 items-center gap-2.5 rounded-full py-1 pl-1.5 transition-colors hover:bg-surface-muted data-popup-open:bg-surface-muted"
          >
            <Avatar
              name={userInfo?.nickname || userInfo?.username}
              size="md"
              className="size-9 bg-linear-to-br from-brand-blue to-brand-cyan text-sm font-medium text-white ring-3 ring-primary-soft"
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
              onClick={() => setDialog('profile')}
            >
              {t('layout.menu.profile')}
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<KeyRound className="size-4 text-fg-muted" aria-hidden="true" />}
              onClick={() => setDialog('change-password')}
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

      {dialog === 'profile' && <ProfileDialog onClose={() => setDialog(null)} />}
      {dialog === 'change-password' && <ChangePasswordDialog onClose={() => setDialog(null)} />}
    </div>
  )
}
