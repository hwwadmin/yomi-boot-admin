import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { PasswordInput } from '@/components/ui/password-input'
import { changePassword } from './api'
import { createChangePasswordSchema, type ChangePasswordForm } from './schema'
import { useFormDialog } from '@/hooks/useFormDialog'
import { useAuthStore } from '@/stores/auth'

export interface ChangePasswordDialogProps {
  onClose: () => void
}

export function ChangePasswordDialog({ onClose }: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const resetAuth = useAuthStore((state) => state.reset)

  const schema = useMemo(() => createChangePasswordSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<ChangePasswordForm>({
    schema,
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
    mutationFn: (values, idempotencyKey) =>
      changePassword(
        { oldPassword: values.oldPassword, newPassword: values.newPassword },
        idempotencyKey,
      ),
    successMessage: t('layout.changePassword.success'),
    onClose,
    onSuccess: () => {
      resetAuth()
      navigate('/login', { replace: true })
    },
  })

  const {
    register,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={onClose}
      title={t('layout.changePassword.title')}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField
        label={t('layout.changePassword.oldPassword')}
        htmlFor="change-password-old"
        required
        error={errors.oldPassword?.message}
      >
        <PasswordInput
          id="change-password-old"
          autoComplete="current-password"
          maxLength={72}
          placeholder={t('layout.changePassword.oldPlaceholder')}
          invalid={Boolean(errors.oldPassword)}
          {...register('oldPassword')}
        />
      </FormField>
      <FormField
        label={t('layout.changePassword.newPassword')}
        htmlFor="change-password-new"
        required
        hint={t('layout.changePassword.newHint')}
        error={errors.newPassword?.message}
      >
        <PasswordInput
          id="change-password-new"
          autoComplete="new-password"
          maxLength={72}
          placeholder={t('layout.changePassword.newPlaceholder')}
          invalid={Boolean(errors.newPassword)}
          {...register('newPassword')}
        />
      </FormField>
      <FormField
        label={t('layout.changePassword.confirmPassword')}
        htmlFor="change-password-confirm"
        required
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="change-password-confirm"
          autoComplete="new-password"
          maxLength={72}
          placeholder={t('layout.changePassword.confirmPlaceholder')}
          invalid={Boolean(errors.confirmPassword)}
          {...register('confirmPassword')}
        />
      </FormField>
    </FormDialog>
  )
}
