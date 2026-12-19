import { Switch as SwitchPrimitive } from '@base-ui/react/switch'
import { LoaderCircle } from 'lucide-react'

import { cn } from '@/lib/utils'

import { useFieldAria } from './field-context'

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  pending?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
}

export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  pending = false,
  id,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: SwitchProps) {
  const fieldAria = useFieldAria({ 'aria-describedby': ariaDescribedBy })
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={(value) => {
        if (disabled || pending) return
        onCheckedChange(Boolean(value))
      }}
      disabled={disabled || pending}
      aria-label={ariaLabel}
      aria-invalid={fieldAria['aria-invalid']}
      aria-describedby={fieldAria['aria-describedby']}
      className={cn(
        'relative inline-flex h-4.75 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border-strong px-0.5 transition-colors data-checked:bg-primary data-checked:bg-linear-to-r data-checked:from-brand-blue data-checked:to-brand-sky data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className,
      )}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'block size-3.5 rounded-full bg-white shadow-xs transition-transform data-checked:translate-x-4',
          pending && 'opacity-0',
        )}
      />
      {pending && (
        <LoaderCircle
          className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 animate-spin text-fg-muted"
          aria-hidden="true"
        />
      )}
    </SwitchPrimitive.Root>
  )
}
