import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { PasswordInput } from '@/components/ui/password-input'
import { resetUserPassword } from '@/features/system-user/api'
import { toast } from '@/lib/toast'
import type { UserItem } from '@/api/types'

export interface UserResetPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: UserItem | null
}

export function UserResetPasswordDialog({
  open,
  onOpenChange,
  target,
}: UserResetPasswordDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()

  const schema = useMemo(
    () =>
      z.object({
        newPassword: z
          .string()
          .min(1, t('system.user.validation.newPasswordRequired'))
          .min(6, t('validation.passwordLength'))
          .max(72, t('validation.passwordLength')),
      }),
    [t],
  )

  type ResetPasswordForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '' },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!open) return
    reset({ newPassword: '' })
  }, [open, target?.id, reset])

  const onSubmit = handleSubmit(async (values) => {
    if (!target) return
    try {
      await resetUserPassword({ id: target.id, newPassword: values.newPassword })
      toast.success(t('system.user.resetPassword.success'))
      onOpenChange(false)
    } catch {
      // 失败保留弹窗内容
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('system.user.resetPassword.title')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={isSubmitting} onClick={() => void onSubmit()}>
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden />
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
          <span className="text-fg-muted">{t('system.user.resetPassword.userLabel')}</span>
          <span className="truncate font-medium text-fg">{target?.nickname}</span>
          <span className="truncate font-mono text-xs text-fg-subtle">@{target?.username}</span>
        </div>
        <FormField
          label={t('system.user.resetPassword.newPassword')}
          htmlFor={`${idPrefix}-new-password`}
          required
          hint={t('system.user.resetPassword.hint')}
          error={errors.newPassword?.message}
        >
          <PasswordInput
            id={`${idPrefix}-new-password`}
            autoComplete="new-password"
            placeholder={t('system.user.resetPassword.placeholder')}
            maxLength={72}
            invalid={Boolean(errors.newPassword)}
            {...register('newPassword')}
          />
        </FormField>
      </form>
    </Dialog>
  )
}
