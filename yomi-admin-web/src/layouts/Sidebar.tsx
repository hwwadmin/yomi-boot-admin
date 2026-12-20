import {
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'

import logoUrl from '@/assets/logo-mark.png'
import { IconButton } from '@/components/ui/button'
import { usePermissions } from '@/app/permissions'
import { cn } from '@/lib/utils'
import { groupMenuSections, type MenuNode } from '@/lib/permissions'
import type { SidebarSection } from '@/lib/route-types'
import { useAppStore } from '@/stores/app'

import { resolveMenuIcon } from '@/lib/menu-icons'

import './sidebar.css'

export interface SidebarProps {
  mobile?: boolean
  onNavigate?: () => void
}

const sectionIcons: Partial<Record<SidebarSection, LucideIcon>> = {
  system: Settings,
  audit: Shield,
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
  const idPrefix = useId()
  const [openSections, setOpenSections] = useState<Partial<Record<SidebarSection, boolean>>>({})
  const activeSection = sections.find((section) =>
    section.items.some((item) => isPathActive(location.pathname, item.path)),
  )?.key
  const [lastActiveSection, setLastActiveSection] = useState(activeSection)

  if (lastActiveSection !== activeSection) {
    setLastActiveSection(activeSection)
    if (activeSection) {
      setOpenSections((previous) => ({ ...previous, [activeSection]: true }))
    }
  }

  function toggleSection(key: SidebarSection) {
    setOpenSections((previous) => ({
      ...previous,
      [key]: !(previous[key] ?? key === activeSection),
    }))
  }

  function renderItem(node: MenuNode, nested = false) {
    const Icon = resolveMenuIcon(node.icon)
    const active = isPathActive(location.pathname, node.path)
    const className = cn(
      'sidebar-item h-10 gap-3 text-sm',
      nested ? 'w-full px-2.5' : 'sidebar-top-item px-2.5',
      active && 'is-active sidebar-current',
    )
    const content = (
      <>
        {Icon && <Icon className="size-4.5 shrink-0" aria-hidden="true" />}
        <span className="truncate">{t(node.titleKey)}</span>
      </>
    )
    if (!nested) {
      return (
        <NavLink key={node.path} to={node.path} end onClick={onNavigate} className={className}>
          {content}
        </NavLink>
      )
    }
    return (
      <div key={node.path} className="sidebar-tree-node">
        <NavLink to={node.path} end onClick={onNavigate} className={className}>
          {content}
        </NavLink>
      </div>
    )
  }

  return (
    <div className="sidebar relative flex h-full min-h-0 flex-col overflow-hidden">
      <div
        className={cn(
          'sidebar-header relative flex h-16 shrink-0 items-center md:h-18.25',
          collapsed ? 'justify-center px-2' : 'gap-3 px-5.5',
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
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-blue-100 transition-colors hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label={t('layout.sidebar.label')}
        className={cn('relative min-h-0 flex-1 overflow-y-auto py-3', collapsed ? 'px-2' : 'px-3')}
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
          <div className="flex flex-col gap-1.5">
            {sections.map((section) => {
              if (section.key === 'main') {
                return section.items.map((node) => renderItem(node))
              }
              const Icon = sectionIcons[section.key]
              const open = openSections[section.key] ?? section.key === activeSection
              const panelId = `${idPrefix}-${section.key}`
              return (
                <div key={section.key} className="sidebar-group flex flex-col">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleSection(section.key)}
                    className={cn(
                      'sidebar-item sidebar-top-item h-10 w-full gap-3 px-2.5 text-sm',
                      activeSection === section.key && 'is-current-group',
                    )}
                  >
                    {Icon && <Icon className="size-4.5 shrink-0" aria-hidden="true" />}
                    <span className="truncate">{t(`layout.sidebar.sections.${section.key}`)}</span>
                    <ChevronDown className="sidebar-group-chevron" aria-hidden="true" />
                  </button>
                  <div
                    id={panelId}
                    className={cn('sidebar-collapse', open && 'is-open')}
                    aria-hidden={!open}
                    inert={!open}
                  >
                    <div className="sidebar-collapse-inner">
                      <div className="sidebar-tree">
                        {section.items.map((node) => renderItem(node, true))}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </nav>

      {!mobile && (
        <div
          className={cn(
            'sidebar-footer relative flex shrink-0 items-center px-2 py-3.5',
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
