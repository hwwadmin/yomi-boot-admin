import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

export interface DialogActionsProps {
  onCancel: () => void
  onConfirm: () => void
  loading?: boolean
  disabled?: boolean
  cancelText?: string
  confirmText?: string
}

export function DialogActions({
  onCancel,
  onConfirm,
  loading = false,
  disabled = false,
  cancelText,
  confirmText,
}: DialogActionsProps) {
  const { t } = useTranslation()

  return (
    <>
      <Button variant="secondary" onClick={onCancel}>
        {cancelText ?? t('common.action.cancel')}
      </Button>
      <Button variant="primary" loading={loading} disabled={disabled} onClick={onConfirm}>
        {confirmText ?? t('common.action.confirm')}
      </Button>
    </>
  )
}
