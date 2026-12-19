import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'

import logoUrl from '@/assets/logo.png'
import { IconButton } from '@/components/ui/button'
import { usePermissions } from '@/app/permissions'
import { cn } from '@/lib/utils'
import { groupMenuSections } from '@/lib/permissions'
import { useAppStore } from '@/stores/app'

import { resolveMenuIcon } from '@/lib/menu-icons'

export interface SidebarProps {
  mobile?: boolean
  onNavigate?: () => void
}

function isPathActive(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

export function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const { t } = useTranslation()
  const { menus } = usePermissions()
  const location = useLocation()
  const collapsedStored = useAppStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const collapsed = mobile ? false : collapsedStored
  const sections = useMemo(() => groupMenuSections(menus), [menus])
  const leaves = useMemo(() => sections.flatMap((section) => section.items), [sections])

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-linear-to-b from-surface via-surface to-primary-soft/60">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full text-primary-soft/80"
        viewBox="0 0 240 180"
        preserveAspectRatio="none"
      >
        <path
          d="M0 120 C48 70 92 82 132 108 C168 131 204 112 240 82 L240 180 L0 180 Z"
          fill="currentColor"
        />
        <path
          d="M0 152 C52 120 108 132 154 150 C188 163 214 150 240 136 L240 180 L0 180 Z"
          fill="currentColor"
          className="opacity-60"
        />
      </svg>

      <div
        className={cn(
          'relative z-10 flex h-16 shrink-0 items-center border-b border-border/70',
          collapsed ? 'justify-center px-2' : 'gap-3 px-4',
        )}
      >
        <img src={logoUrl} alt="" className="size-10 shrink-0" aria-hidden="true" />
        {!collapsed && (
          <span className="min-w-0 flex-1 truncate text-base leading-tight font-semibold tracking-tight text-fg">
            Yomi Admin
          </span>
        )}
        {mobile && (
          <button
            type="button"
            aria-label={t('common.action.close')}
            onClick={onNavigate}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label={t('layout.sidebar.label')}
        className="relative z-10 min-h-0 flex-1 overflow-y-auto px-3 py-2"
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            {leaves.map((node) => {
              const Icon = resolveMenuIcon(node.icon)
              return (
                <NavLink
                  key={node.path}
                  to={node.path}
                  end
                  title={t(node.titleKey)}
                  aria-label={t(node.titleKey)}
                  className={({ isActive }) =>
                    cn(
                      'mx-auto flex size-10 items-center justify-center rounded-xl transition-colors',
                      isActive
                        ? 'bg-primary-soft text-primary-text ring-1 ring-primary/10'
                        : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                    )
                  }
                >
                  {Icon && <Icon className="size-4" aria-hidden="true" />}
                </NavLink>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col">
            {sections.map((section) => (
              <div key={section.key} className="flex flex-col gap-1">
                {section.key !== 'main' && (
                  <div className="px-3 pt-4 pb-1.5 text-xs font-semibold tracking-wider text-fg-subtle">
                    {t(`layout.sidebar.sections.${section.key}`)}
                  </div>
                )}
                {section.items.map((node) => {
                  const Icon = resolveMenuIcon(node.icon)
                  const active = isPathActive(location.pathname, node.path)
                  return (
                    <NavLink
                      key={node.path}
                      to={node.path}
                      end
                      onClick={onNavigate}
                      className={cn(
                        'flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-all',
                        active
                          ? 'bg-linear-to-r from-primary-soft via-primary-soft/80 to-primary-soft/30 font-medium text-primary-text ring-1 ring-primary/10'
                          : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                      )}
                    >
                      {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
                      <span className="truncate">{t(node.titleKey)}</span>
                    </NavLink>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </nav>

      {!mobile && (
        <div
          className={cn(
            'relative z-10 flex shrink-0 items-center border-t border-border/70 p-3',
            collapsed ? 'justify-center' : 'justify-end',
          )}
        >
          <IconButton
            size="icon-sm"
            variant="ghost"
            aria-label={collapsed ? t('layout.sidebar.expand') : t('layout.sidebar.collapse')}
            onClick={toggleSidebar}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
          </IconButton>
        </div>
      )}
    </div>
  )
}
