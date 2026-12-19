import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { PasswordInput } from '@/components/ui/password-input'
import { resetUserPassword } from '@/features/system-user/api'
import { createResetPasswordSchema, type ResetPasswordForm } from '@/features/system-user/schema'
import { useApiMutation } from '@/hooks/useApiMutation'
import type { UserItem } from '@/api/types'

export interface UserResetPasswordDialogProps {
  target: UserItem
  onClose: () => void
}

export function UserResetPasswordDialog({ target, onClose }: UserResetPasswordDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const [submitting, setSubmitting] = useState(false)

  const schema = useMemo(() => createResetPasswordSchema(t), [t])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '' },
    mode: 'onTouched',
  })

  const resetMutation = useApiMutation({
    mutationFn: (values: ResetPasswordForm) =>
      resetUserPassword({ id: target.id, newPassword: values.newPassword }),
    successMessage: t('system.user.resetPassword.success'),
    onSuccess: onClose,
  })

  const onSubmit = handleSubmit((values) => {
    if (submitting) return
    setSubmitting(true)
    resetMutation.mutate(values, {
      onSettled: () => {
        setSubmitting(false)
      },
    })
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.user.resetPassword.title')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={resetMutation.isPending || submitting}
            onClick={() => void onSubmit()}
          >
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={resetMutation.isPending || submitting} />
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
          <span className="text-fg-muted">{t('system.user.resetPassword.userLabel')}</span>
          <span className="truncate font-medium text-fg">{target.nickname}</span>
          <span className="truncate font-mono text-xs text-fg-subtle">@{target.username}</span>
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
