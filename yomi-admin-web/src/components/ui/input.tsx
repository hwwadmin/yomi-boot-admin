import type { ComponentProps, ReactNode } from 'react'

import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { useFieldAria } from './field-context'

import { inputBaseClass } from './styles'

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  invalid?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
  endAdornment?: ReactNode
  clearable?: boolean
  onClear?: () => void
  inputClassName?: string
}

export function Input({
  className,
  inputClassName,
  invalid,
  leadingIcon,
  trailingIcon,
  endAdornment,
  clearable = false,
  onClear,
  value,
  disabled,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: InputProps) {
  const { t } = useTranslation()
  const fieldAria = useFieldAria({
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': invalid ? true : ariaInvalid,
  })
  const showClear = clearable && value !== undefined && String(value).length > 0 && !disabled
  const hasTrailing = showClear || Boolean(trailingIcon) || Boolean(endAdornment)

  return (
    <div className={cn('relative flex w-full min-w-0 items-center', className)}>
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3 z-10 flex text-fg-subtle">
          {leadingIcon}
        </span>
      )}
      <input
        className={cn(
          inputBaseClass,
          leadingIcon ? 'pl-9' : 'pl-3.5',
          hasTrailing ? 'pr-10' : 'pr-3.5',
          inputClassName,
        )}
        value={value}
        disabled={disabled}
        {...props}
        aria-invalid={fieldAria['aria-invalid']}
        aria-describedby={fieldAria['aria-describedby']}
      />
      {showClear && (
        <button
          type="button"
          className="absolute right-2 flex size-6 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:text-fg"
          aria-label={t('common.action.clear')}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClear}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
      {!showClear && endAdornment && (
        <span className="absolute right-2 flex items-center">{endAdornment}</span>
      )}
      {!showClear && !endAdornment && trailingIcon && (
        <span className="pointer-events-none absolute right-3.5 flex text-fg-subtle">
          {trailingIcon}
        </span>
      )}
    </div>
  )
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  invalid?: boolean
}

export function Textarea({
  className,
  invalid,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: TextareaProps) {
  const fieldAria = useFieldAria({
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': invalid ? true : ariaInvalid,
  })
  return (
    <textarea
      className={cn(
        'min-h-24 w-full resize-y rounded-control border border-input-border bg-input px-3.5 py-2.5 text-sm text-fg shadow-xs transition-colors outline-none placeholder:text-fg-subtle hover:border-border-strong disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-muted aria-invalid:border-danger',
        className,
      )}
      {...props}
      aria-invalid={fieldAria['aria-invalid']}
      aria-describedby={fieldAria['aria-describedby']}
    />
  )
}
