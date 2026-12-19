import type { ReactNode } from 'react'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

import { useFieldAria } from './field-context'
import { controlTriggerClass, popupPanelClass } from './styles'

export interface SelectOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface SelectProps {
  value: string
  onValueChange: (value: string) => void
  options: readonly SelectOption[]
  placeholder?: string
  disabled?: boolean
  id?: string
  className?: string
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  disabled = false,
  id,
  className,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: SelectProps) {
  const fieldAria = useFieldAria({ 'aria-describedby': ariaDescribedBy })
  const hasEmptyOption = options.some((option) => option.value === '')
  const selectValue = value === '' && !hasEmptyOption ? null : value

  return (
    <SelectPrimitive.Root
      items={[...options]}
      value={selectValue}
      onValueChange={(next) => onValueChange(next == null ? '' : String(next))}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || fieldAria['aria-invalid'] || undefined}
        aria-describedby={fieldAria['aria-describedby']}
        className={cn(controlTriggerClass, invalid && 'border-danger', className)}
      >
        <span className="min-w-0 flex-1 truncate text-left">
          <SelectPrimitive.Value
            className="data-placeholder:text-fg-subtle"
            placeholder={placeholder}
          />
        </span>
        <SelectPrimitive.Icon className="flex shrink-0 text-fg-subtle">
          <ChevronDown className="size-4" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          align="start"
          sideOffset={4}
          alignItemWithTrigger={false}
          className="z-50 outline-none"
        >
          <SelectPrimitive.Popup
            className={cn(popupPanelClass, 'max-h-72 min-w-(--anchor-width) overflow-y-auto p-1')}
          >
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="flex cursor-default items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-sm text-fg outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-surface-muted"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="flex shrink-0 text-primary-text">
                    <Check className="size-4" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
