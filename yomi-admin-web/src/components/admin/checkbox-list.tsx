import type { ReactNode } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

export interface CheckboxListProps {
  children: ReactNode
  className?: string
}

export function CheckboxList({ children, className }: CheckboxListProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

export interface CheckboxListItemProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: ReactNode
  code?: ReactNode
  tag?: ReactNode
  disabled?: boolean
  className?: string
  nameClassName?: string
  codeClassName?: string
}

export function CheckboxListItem({
  checked,
  onCheckedChange,
  label,
  code,
  tag,
  disabled = false,
  className,
  nameClassName,
  codeClassName,
}: CheckboxListItemProps) {
  return (
    <Checkbox
      checked={checked}
      disabled={disabled}
      onCheckedChange={onCheckedChange}
      className={cn('w-full rounded-md px-2 py-2 hover:bg-surface-muted', className)}
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className={cn('text-sm text-fg', nameClassName)}>{label}</span>
        {code && (
          <span className={cn('font-mono text-xs text-fg-subtle', codeClassName)}>{code}</span>
        )}
        {tag}
      </span>
    </Checkbox>
  )
}
