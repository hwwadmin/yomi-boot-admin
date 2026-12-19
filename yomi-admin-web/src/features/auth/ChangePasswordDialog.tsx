import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { PasswordInput } from '@/components/ui/password-input'
import { changePassword } from './api'
import { createChangePasswordSchema, type ChangePasswordForm } from './schema'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { useAuthStore } from '@/stores/auth'

export interface ChangePasswordDialogProps {
  onClose: () => void
}

export function ChangePasswordDialog({ onClose }: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const resetAuth = useAuthStore((state) => state.reset)
  const idempotency = useIdempotencyKey()
  const [submitting, setSubmitting] = useState(false)

  const schema = useMemo(() => createChangePasswordSchema(t), [t])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
    mode: 'onTouched',
  })

  const changeMutation = useApiMutation({
    mutationFn: (values: ChangePasswordForm) =>
      changePassword(
        { oldPassword: values.oldPassword, newPassword: values.newPassword },
        idempotency.get(),
      ),
    successMessage: t('layout.changePassword.success'),
    onSuccess: () => {
      idempotency.clear()
      onClose()
      resetAuth()
      navigate('/login', { replace: true })
    },
  })

  const onSubmit = handleSubmit((values) => {
    if (submitting) return
    setSubmitting(true)
    changeMutation.mutate(values, {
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
      title={t('layout.changePassword.title')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={changeMutation.isPending || submitting}
            onClick={() => void onSubmit()}
          >
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={changeMutation.isPending || submitting} />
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
      </form>
    </Dialog>
  )
}
