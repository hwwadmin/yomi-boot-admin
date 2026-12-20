import type { ReactNode } from 'react'

import { DialogActions } from '@/components/admin/dialog-actions'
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
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={title}
      size={size}
      footer={
        <DialogActions
          onCancel={onClose}
          onConfirm={() => void onSubmit()}
          loading={submitting}
          cancelText={cancelText}
          confirmText={confirmText}
        />
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={submitting} />
        {children}
      </form>
    </Dialog>
  )
}
