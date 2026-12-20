import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { createUser, updateUser } from '@/features/system-user/api'
import { createUserFormSchema, type UserForm } from '@/features/system-user/schema'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog } from '@/hooks/useFormDialog'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem } from '@/api/types'

export interface UserFormDialogProps {
  editing: UserItem | null
  onClose: () => void
}

export function UserFormDialog({ editing, onClose }: UserFormDialogProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const fieldId = useFieldId()
  const isEdit = editing !== null

  const schema = useMemo(() => createUserFormSchema(t, isEdit), [isEdit, t])

  const { form, pending, onSubmit } = useFormDialog<UserForm>({
    schema,
    defaultValues: editing
      ? {
          username: editing.username,
          password: '',
          nickname: editing.nickname,
          email: editing.email,
          phone: editing.phone,
          status: editing.status,
        }
      : {
          username: '',
          password: '',
          nickname: '',
          email: '',
          phone: '',
          status: 'ENABLED',
        },
    mutationFn: (values, idempotencyKey) => {
      if (editing) {
        return updateUser({
          id: editing.id,
          nickname: values.nickname.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          status: values.status,
        })
      }
      return createUser(
        {
          username: values.username.trim(),
          password: values.password,
          nickname: values.nickname.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          status: values.status,
        },
        idempotencyKey,
      )
    },
    successMessage: t(isEdit ? 'system.user.saveSuccess' : 'system.user.createSuccess'),
    invalidateKeys: [queryKeys.users.root, queryKeys.auth.profileRoot],
    onClose,
    beforeSubmit: async (values) => {
      if (!editing || values.status === editing.status) return true
      const disabling = values.status === 'DISABLED'
      return confirm({
        title: t(
          disabling
            ? 'system.user.statusConfirm.disableTitle'
            : 'system.user.statusConfirm.enableTitle',
        ),
        message: t(
          disabling
            ? 'system.user.statusConfirm.disableMessage'
            : 'system.user.statusConfirm.enableMessage',
          { name: values.nickname.trim() },
        ),
      })
    },
  })

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={onClose}
      title={t(isEdit ? 'system.user.dialog.editTitle' : 'system.user.dialog.createTitle')}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField
        label={t('common.field.username')}
        htmlFor={fieldId('username')}
        required
        error={errors.username?.message}
      >
        <Input
          id={fieldId('username')}
          disabled={isEdit}
          inputClassName="font-mono"
          placeholder={t('system.user.dialog.usernamePlaceholder')}
          maxLength={32}
          autoComplete="off"
          invalid={Boolean(errors.username)}
          {...register('username')}
        />
      </FormField>

      {!isEdit && (
        <FormField
          label={t('common.field.password')}
          htmlFor={fieldId('password')}
          required
          error={errors.password?.message}
        >
          <PasswordInput
            id={fieldId('password')}
            autoComplete="new-password"
            placeholder={t('system.user.dialog.passwordPlaceholder')}
            maxLength={72}
            invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </FormField>
      )}

      <FormField
        label={t('common.field.nickname')}
        htmlFor={fieldId('nickname')}
        required
        error={errors.nickname?.message}
      >
        <Input
          id={fieldId('nickname')}
          maxLength={32}
          invalid={Boolean(errors.nickname)}
          {...register('nickname')}
        />
      </FormField>

      <FormField
        label={t('common.field.email')}
        htmlFor={fieldId('email')}
        error={errors.email?.message}
      >
        <Input
          id={fieldId('email')}
          maxLength={64}
          autoComplete="off"
          invalid={Boolean(errors.email)}
          {...register('email')}
        />
      </FormField>

      <FormField
        label={t('common.field.phone')}
        htmlFor={fieldId('phone')}
        error={errors.phone?.message}
      >
        <Input
          id={fieldId('phone')}
          maxLength={11}
          inputMode="tel"
          autoComplete="off"
          invalid={Boolean(errors.phone)}
          {...register('phone')}
        />
      </FormField>

      <FormField label={t('common.field.status')} required>
        <RadioGroup
          value={watch('status')}
          onValueChange={(value) => setValue('status', value as 'ENABLED' | 'DISABLED')}
        >
          <RadioOption value="ENABLED" label={t('system.user.dialog.enabled')} />
          <RadioOption value="DISABLED" label={t('system.user.dialog.disabled')} />
        </RadioGroup>
      </FormField>
    </FormDialog>
  )
}
