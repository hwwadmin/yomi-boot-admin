import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface EntitySummaryProps {
  label: ReactNode
  name: ReactNode
  code?: ReactNode
  className?: string
}

/** 弹窗顶部的目标实体摘要：标签 + 名称 + 等宽编码 */
export function EntitySummary({ label, name, code, className }: EntitySummaryProps) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-divider bg-surface-muted/40 px-3 py-2 text-sm',
        className,
      )}
    >
      <span className="text-xs font-medium text-fg-subtle">{label}</span>
      <span className="truncate font-medium text-fg">{name}</span>
      {code && <span className="truncate font-mono text-xs text-fg-subtle">{code}</span>}
    </div>
  )
}
