import type { ReactNode } from 'react'

import { Radio } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'

import { cn } from '@/lib/utils'

import { useFieldAria } from './field-context'

export interface RadioGroupProps {
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  className?: string
  'aria-describedby'?: string
  children: ReactNode
}

export function RadioGroup({
  value,
  onValueChange,
  disabled = false,
  className,
  'aria-describedby': ariaDescribedBy,
  children,
}: RadioGroupProps) {
  const fieldAria = useFieldAria({ 'aria-describedby': ariaDescribedBy })
  return (
    <RadioGroupPrimitive
      value={value}
      onValueChange={(next) => {
        if (next != null) onValueChange(String(next))
      }}
      disabled={disabled}
      aria-invalid={fieldAria['aria-invalid']}
      aria-describedby={fieldAria['aria-describedby']}
      className={cn('flex flex-wrap items-center gap-x-5 gap-y-2', className)}
    >
      {children}
    </RadioGroupPrimitive>
  )
}

export interface RadioOptionProps {
  value: string
  label: ReactNode
  disabled?: boolean
}

export function RadioOption({ value, label, disabled = false }: RadioOptionProps) {
  return (
    <label
      className={cn(
        'flex items-center gap-2 text-sm text-fg',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      )}
    >
      <Radio.Root
        value={value}
        disabled={disabled}
        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface transition-colors data-checked:border-primary data-checked:bg-primary"
      >
        <Radio.Indicator className="flex items-center justify-center data-unchecked:hidden">
          <span className="size-1.5 rounded-full bg-primary-foreground" aria-hidden="true" />
        </Radio.Indicator>
      </Radio.Root>
      <span className="leading-5">{label}</span>
    </label>
  )
}
