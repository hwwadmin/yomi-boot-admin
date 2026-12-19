import { useState } from 'react'

import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { Input, type InputProps } from './input'

export type PasswordInputProps = Omit<
  InputProps,
  'type' | 'trailingIcon' | 'endAdornment' | 'clearable' | 'onClear'
>

export function PasswordInput({ inputClassName, ...props }: PasswordInputProps) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      inputClassName={cn('pr-11', inputClassName)}
      endAdornment={
        <button
          type="button"
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          className="flex size-6 items-center justify-center rounded text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      }
    />
  )
}
