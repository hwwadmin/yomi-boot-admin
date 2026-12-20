import { useTranslation } from 'react-i18next'

import { StatusDot, type Tone } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import type { Status } from '@/api/types'

export interface StatusSwitchCellProps {
  status: Status
  editable: boolean
  onChange: (status: Status) => void
  pending?: boolean
  disabled?: boolean
  enabledLabel?: string
  disabledLabel?: string
  readOnlyTone?: Tone
  ariaLabel?: string
}

/** 表格状态列：可编辑时显示启停开关，无权限时退回只读状态点 */
export function StatusSwitchCell({
  status,
  editable,
  onChange,
  pending = false,
  disabled = false,
  enabledLabel,
  disabledLabel,
  readOnlyTone = 'neutral',
  ariaLabel,
}: StatusSwitchCellProps) {
  const { t } = useTranslation()
  const enabled = status === 'ENABLED'
  const label = enabled
    ? (enabledLabel ?? t('common.status.enabled'))
    : (disabledLabel ?? t('common.status.disabled'))

  if (!editable) {
    return <StatusDot tone={enabled ? 'success' : readOnlyTone}>{label}</StatusDot>
  }

  return (
    <Switch
      checked={enabled}
      disabled={disabled}
      pending={pending}
      aria-label={ariaLabel ?? t('common.field.status')}
      onCheckedChange={(checked) => onChange(checked ? 'ENABLED' : 'DISABLED')}
    />
  )
}
