import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function DescriptionList({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <dl className={cn('grid grid-cols-1 gap-x-4.5 sm:grid-cols-2', className)}>{children}</dl>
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
    <div
      className={cn(
        'description-item grid min-h-10.5 min-w-0 items-center gap-x-2 border-b border-divider py-2',
        full && 'sm:col-span-2',
        className,
      )}
    >
      <dt className="text-caption wrap-anywhere text-fg-subtle">{label}</dt>
      <dd className="text-sm leading-5 wrap-anywhere text-fg">{children}</dd>
    </div>
  )
}
