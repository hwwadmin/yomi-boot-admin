import type { ReactNode } from 'react'

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

export interface CheckboxProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
  className?: string
  children?: ReactNode
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled = false,
  id,
  className,
  children,
}: CheckboxProps) {
  return (
    <label
      className={cn(
        'flex items-start gap-2.5 text-sm text-fg',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        className,
      )}
    >
      <CheckboxPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(Boolean(value))}
        disabled={disabled}
        className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface text-primary-foreground transition-colors data-checked:border-primary data-checked:bg-primary"
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center data-unchecked:hidden">
          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {children && <span className="min-w-0 flex-1 leading-5">{children}</span>}
    </label>
  )
}
