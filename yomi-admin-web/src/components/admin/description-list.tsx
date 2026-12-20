import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function DescriptionList({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-divider bg-surface-muted/40 p-4 sm:grid-cols-2',
        className,
      )}
    >
      {children}
    </dl>
  )
}

export interface DescriptionItemProps {
  label: ReactNode
  children: ReactNode
  full?: boolean
  className?: string
}

export function DescriptionItem({
  label,
  children,
  full = false,
  className,
}: DescriptionItemProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', full && 'sm:col-span-2', className)}>
      <dt className="text-xs font-medium wrap-anywhere text-fg-subtle">{label}</dt>
      <dd className="text-sm leading-5 wrap-anywhere text-fg">{children}</dd>
    </div>
  )
}
