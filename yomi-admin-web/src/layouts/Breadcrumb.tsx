import { Fragment, useMemo } from 'react'

import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { findBreadcrumb } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { appRouteTree } from '@/routes/route-meta'

export function Breadcrumb({ className }: { className?: string }) {
  const { t } = useTranslation()
  const location = useLocation()
  const items = useMemo(() => findBreadcrumb(appRouteTree, location.pathname), [location.pathname])

  const isDashboard = items.length === 1 && items[0]?.path === '/dashboard'
  if (items.length === 0 || isDashboard) return null

  return (
    <nav
      aria-label={t('layout.breadcrumb.label')}
      className={cn('hidden min-w-0 items-center gap-3 text-sm sm:flex', className)}
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <Fragment key={item.path}>
            {index > 0 && (
              <ChevronRight className="size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
            )}
            {item.linkable && !isLast ? (
              <Link
                to={item.path}
                className="truncate text-fg-muted transition-colors hover:text-fg"
              >
                {t(item.titleKey)}
              </Link>
            ) : (
              <span
                className={cn(
                  'truncate',
                  isLast ? 'text-lg font-heading text-fg' : 'text-fg-muted',
                )}
              >
                {t(item.titleKey)}
              </span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
