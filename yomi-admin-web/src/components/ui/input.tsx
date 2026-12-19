import type { ComponentProps, ReactNode } from 'react'

import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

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
  ...props
}: InputProps) {
  const { t } = useTranslation()
  const showClear = clearable && value !== undefined && String(value).length > 0 && !disabled
  const hasTrailing = showClear || Boolean(trailingIcon) || Boolean(endAdornment)

  return (
    <div className={cn('relative flex w-full items-center', className)}>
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
        aria-invalid={invalid || undefined}
        {...props}
      />
      {showClear && (
        <button
          type="button"
          className="absolute right-2 flex size-6 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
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

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-fg shadow-xs transition-colors outline-none placeholder:text-fg-subtle hover:border-border-strong disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-muted aria-invalid:border-danger',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}
