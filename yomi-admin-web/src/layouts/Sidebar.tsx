import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'

import logoUrl from '@/assets/logo-mark.png'
import { IconButton } from '@/components/ui/button'
import { usePermissions } from '@/app/permissions'
import { cn } from '@/lib/utils'
import { groupMenuSections } from '@/lib/permissions'
import { useAppStore } from '@/stores/app'

import { resolveMenuIcon } from '@/lib/menu-icons'

import './sidebar.css'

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
    <div className="sidebar relative flex h-full min-h-0 flex-col overflow-hidden">
      <div
        className={cn(
          'relative flex h-19.5 shrink-0 items-center',
          collapsed ? 'justify-center px-2' : 'gap-3 px-6',
        )}
      >
        <img src={logoUrl} alt="" className="h-8.25 w-9 shrink-0" aria-hidden="true" />
        {!collapsed && (
          <span className="min-w-0 flex-1 truncate font-display text-xl leading-tight font-heading tracking-tight text-white">
            Yomi Admin
          </span>
        )}
        {mobile && (
          <button
            type="button"
            aria-label={t('common.action.close')}
            onClick={onNavigate}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-blue-100 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label={t('layout.sidebar.label')}
        className={cn(
          'relative min-h-0 flex-1 overflow-y-auto py-3',
          collapsed ? 'px-2' : 'px-3.75',
        )}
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
                    cn('sidebar-item size-10 justify-center', isActive && 'is-active')
                  }
                >
                  {Icon && <Icon className="size-4.5" aria-hidden="true" />}
                </NavLink>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col">
            {sections.map((section) => (
              <div key={section.key} className="flex flex-col gap-1">
                {section.key !== 'main' && (
                  <div className="px-3.75 pt-6.5 pb-1.75 text-xs leading-4.5 font-medium tracking-wider text-fg-subtle">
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
                        'sidebar-item h-11.25 gap-3.5 px-4.25 text-label tracking-wide',
                        active && 'is-active sidebar-current',
                      )}
                    >
                      {Icon && <Icon className="size-4.5 shrink-0" aria-hidden="true" />}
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
            'relative flex shrink-0 items-center px-2 py-4',
            collapsed ? 'justify-center' : 'justify-end pr-5',
          )}
        >
          <IconButton
            size="icon-sm"
            className="size-8.5 rounded-control border border-white/15 bg-surface/60 text-blue-100 backdrop-blur-md hover:bg-white/15 hover:text-white"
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
