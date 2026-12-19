import { createContext, useContext, type ComponentProps } from 'react'

export interface FieldContextValue {
  errorId?: string
  hintId?: string
  invalid?: boolean
}

export const FieldContext = createContext<FieldContextValue>({})

type AriaInvalid = ComponentProps<'input'>['aria-invalid']

interface FieldAriaProps {
  'aria-describedby'?: string
  'aria-invalid'?: AriaInvalid
}

function normalizeInvalid(value: AriaInvalid): boolean | undefined {
  if (value === undefined || value === false || value === 'false') return undefined
  return true
}

export function useFieldAria(props: FieldAriaProps = {}) {
  const context = useContext(FieldContext)
  const describedBy = [props['aria-describedby'], context.errorId, context.hintId]
    .filter(Boolean)
    .join(' ')
  const invalid = normalizeInvalid(props['aria-invalid']) ?? context.invalid

  return {
    'aria-describedby': describedBy || undefined,
    'aria-invalid': invalid || undefined,
  }
}
