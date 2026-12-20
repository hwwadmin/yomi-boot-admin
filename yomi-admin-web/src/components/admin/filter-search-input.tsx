import { Search } from 'lucide-react'

import { Input } from '@/components/ui/input'

export interface FilterSearchInputProps {
  filter: {
    value: string
    setValue: (value: string) => void
    submit?: () => void
    clear: () => void
  }
  placeholder?: string
  className?: string
  ariaLabel?: string
  showIcon?: boolean
}

export function FilterSearchInput({
  filter,
  placeholder,
  className,
  ariaLabel,
  showIcon = true,
}: FilterSearchInputProps) {
  return (
    <Input
      aria-label={ariaLabel}
      className={className}
      clearable
      leadingIcon={showIcon ? <Search className="size-4" aria-hidden="true" /> : undefined}
      placeholder={placeholder}
      value={filter.value}
      onChange={(event) => filter.setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') filter.submit?.()
      }}
      onClear={filter.clear}
    />
  )
}
