import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface FormFieldProps {
  label: ReactNode
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}

export function FormField({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const labelClassName = 'text-sm font-medium text-fg'
  const labelContent = (
    <>
      {label}
      {required && (
        <span className="ml-0.5 text-danger" aria-hidden="true">
          *
        </span>
      )}
    </>
  )

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClassName}>
          {labelContent}
        </label>
      ) : (
        <span className={labelClassName}>{labelContent}</span>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-fg-subtle">{hint}</p>
      ) : null}
    </div>
  )
}
