import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { EntitySummary } from '@/components/admin/entity-summary'
import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { PasswordInput } from '@/components/ui/password-input'
import { resetUserPassword } from '@/features/system-user/api'
import { createResetPasswordSchema, type ResetPasswordForm } from '@/features/system-user/schema'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog } from '@/hooks/useFormDialog'
import type { UserItem } from '@/api/types'

export interface UserResetPasswordDialogProps {
  target: UserItem
  onClose: () => void
}

export function UserResetPasswordDialog({ target, onClose }: UserResetPasswordDialogProps) {
  const { t } = useTranslation()
  const fieldId = useFieldId()

  const schema = useMemo(() => createResetPasswordSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<ResetPasswordForm>({
    schema,
    defaultValues: { newPassword: '' },
    mutationFn: (values) => resetUserPassword({ id: target.id, newPassword: values.newPassword }),
    successMessage: t('system.user.resetPassword.success'),
    onClose,
  })

  const {
    register,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={onClose}
      title={t('system.user.resetPassword.title')}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <EntitySummary
        label={t('system.user.resetPassword.userLabel')}
        name={target.nickname}
        code={`@${target.username}`}
      />
      <FormField
        label={t('system.user.resetPassword.newPassword')}
        htmlFor={fieldId('new-password')}
        required
        hint={t('system.user.resetPassword.hint')}
        error={errors.newPassword?.message}
      >
        <PasswordInput
          id={fieldId('new-password')}
          autoComplete="new-password"
          placeholder={t('system.user.resetPassword.placeholder')}
          maxLength={72}
          invalid={Boolean(errors.newPassword)}
          {...register('newPassword')}
        />
      </FormField>
    </FormDialog>
  )
}
