import type { ReactNode } from 'react'

import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Dialog, type DialogSize } from '@/components/ui/dialog'

export interface FormDialogProps {
  onClose: () => void
  title: ReactNode
  onSubmit: () => void | Promise<void>
  submitting?: boolean
  size?: DialogSize
  cancelText?: string
  confirmText?: string
  children: ReactNode
}

/** 表单弹窗外壳：统一 Dialog 标题、footer 取消/确认与 form 提交流程 */
export function FormDialog({
  onClose,
  title,
  onSubmit,
  submitting = false,
  size = 'md',
  cancelText,
  confirmText,
  children,
}: FormDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={title}
      size={size}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelText ?? t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={submitting} onClick={() => void onSubmit()}>
            {confirmText ?? t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={submitting} />
        {children}
      </form>
    </Dialog>
  )
}
