import { Search } from 'lucide-react'

import { Checkbox } from '@/components/ui/checkbox'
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
  exactMatch?: {
    checked: boolean
    label: string
    placeholder: string
    onChange: (checked: boolean, keyword: string) => void
  }
}

export function FilterSearchInput({
  filter,
  placeholder,
  className,
  ariaLabel,
  showIcon = true,
  exactMatch,
}: FilterSearchInputProps) {
  const input = (
    <Input
      aria-label={ariaLabel}
      className={className}
      clearable
      leadingIcon={showIcon ? <Search className="size-4" aria-hidden="true" /> : undefined}
      placeholder={exactMatch?.checked ? exactMatch.placeholder : placeholder}
      value={filter.value}
      onChange={(event) => filter.setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') filter.submit?.()
      }}
      onClear={filter.clear}
    />
  )
  if (!exactMatch) return input

  return (
    <>
      {input}
      <Checkbox
        checked={exactMatch.checked}
        onCheckedChange={(checked) => exactMatch.onChange(checked, filter.value.trim())}
      >
        {exactMatch.label}
      </Checkbox>
    </>
  )
}
