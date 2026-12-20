import { useTranslation } from 'react-i18next'

import { Select, type SelectOption } from '@/components/ui/select'
import { normalizeStatus } from '@/lib/listParsers'
import type { Status } from '@/api/types'

export interface StatusFilterSelectProps {
  value: Status | ''
  onChange: (value: Status | '') => void
  allLabel: string
  ariaLabel: string
  enabledLabel?: string
  disabledLabel?: string
  className?: string
}

export function StatusFilterSelect({
  value,
  onChange,
  allLabel,
  ariaLabel,
  enabledLabel,
  disabledLabel,
  className = 'w-40',
}: StatusFilterSelectProps) {
  const { t } = useTranslation()
  const options: SelectOption[] = [
    { value: '', label: allLabel },
    { value: 'ENABLED', label: enabledLabel ?? t('common.status.enabled') },
    { value: 'DISABLED', label: disabledLabel ?? t('common.status.disabled') },
  ]

  return (
    <Select
      aria-label={ariaLabel}
      className={className}
      value={value}
      onValueChange={(next) => onChange(normalizeStatus(next))}
      options={options}
    />
  )
}
