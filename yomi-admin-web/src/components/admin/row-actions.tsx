import type { ReactNode } from 'react'

import { Tooltip } from '@/components/ui/tooltip'
import { usePermissions } from '@/app/permissions'
import { cn } from '@/lib/utils'

export interface RowAction {
  key: string
  label: string
  icon?: ReactNode
  onClick: () => void
  permission?: string | string[]
  destructive?: boolean
  disabled?: boolean
  hidden?: boolean
}

export interface RowActionsProps {
  actions: RowAction[]
}

export function RowActions({ actions }: RowActionsProps) {
  const { can } = usePermissions()
  const visible = actions.filter((action) => !action.hidden && can(action.permission))
  if (visible.length === 0) return <span className="text-fg-subtle">-</span>

  return (
    <div className="inline-flex items-center gap-1 whitespace-nowrap">
      {visible.map((action) => (
        <Tooltip key={action.key} content={action.label}>
          <button
            type="button"
            aria-label={action.label}
            disabled={action.disabled}
            onClick={action.onClick}
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-50',
              action.destructive
                ? 'relative text-danger not-first:ml-1 not-first:before:absolute not-first:before:-left-1.25 not-first:before:h-3.5 not-first:before:w-px not-first:before:bg-border hover:bg-danger-soft'
                : 'text-action first:text-primary-text hover:bg-primary-soft hover:text-primary-text',
            )}
          >
            {action.icon ?? <span className="text-xs font-medium">{action.label.charAt(0)}</span>}
          </button>
        </Tooltip>
      ))}
    </div>
  )
}
