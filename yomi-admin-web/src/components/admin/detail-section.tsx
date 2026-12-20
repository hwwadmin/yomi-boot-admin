import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface DetailSectionProps {
  title: ReactNode
  children: ReactNode
  className?: string
}

/** 详情弹窗分区标题与内容 */
export function DetailSection({ title, children, className }: DetailSectionProps) {
  return (
    <section className={cn('mt-5', className)}>
      <div className="mb-2.5 flex items-center gap-3">
        <h3 className="text-xs font-semibold text-fg-muted">{title}</h3>
        <span className="h-px flex-1 bg-divider" aria-hidden="true" />
      </div>
      <div className="rounded-xl border border-divider bg-surface-muted/40 px-4 py-3.5">
        {children}
      </div>
    </section>
  )
}
