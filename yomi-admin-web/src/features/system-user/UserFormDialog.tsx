import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { createUser, updateUser } from '@/features/system-user/api'
import { createUserFormSchema, type UserForm } from '@/features/system-user/schema'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem } from '@/api/types'

export interface UserFormDialogProps {
  editing: UserItem | null
  onClose: () => void
}

export function UserFormDialog({ editing, onClose }: UserFormDialogProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const [submitting, setSubmitting] = useState(false)
  const isEdit = editing !== null

  const schema = useMemo(() => createUserFormSchema(t, isEdit), [isEdit, t])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UserForm>({
    resolver: zodResolver(schema),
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
    mode: 'onTouched',
  })

  const saveMutation = useApiMutation({
    mutationFn: (values: UserForm) => {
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
        idempotency.get(),
      )
    },
    successMessage: t(isEdit ? 'system.user.saveSuccess' : 'system.user.createSuccess'),
    invalidateKeys: [queryKeys.users.root, queryKeys.auth.profileRoot],
    onSuccess: () => {
      idempotency.clear()
      onClose()
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    if (submitting || saveMutation.isPending) return
    setSubmitting(true)
    if (editing && values.status !== editing.status) {
      const disabling = values.status === 'DISABLED'
      const confirmed = await confirm({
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
      if (!confirmed) {
        setSubmitting(false)
        return
      }
    }
    saveMutation.mutate(values, {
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
      title={t(isEdit ? 'system.user.dialog.editTitle' : 'system.user.dialog.createTitle')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={saveMutation.isPending || submitting}
            onClick={() => void onSubmit()}
          >
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={saveMutation.isPending || submitting} />
        <FormField
          label={t('common.field.username')}
          htmlFor={`${idPrefix}-username`}
          required
          error={errors.username?.message}
        >
          <Input
            id={`${idPrefix}-username`}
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
            htmlFor={`${idPrefix}-password`}
            required
            error={errors.password?.message}
          >
            <PasswordInput
              id={`${idPrefix}-password`}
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
          htmlFor={`${idPrefix}-nickname`}
          required
          error={errors.nickname?.message}
        >
          <Input
            id={`${idPrefix}-nickname`}
            maxLength={32}
            invalid={Boolean(errors.nickname)}
            {...register('nickname')}
          />
        </FormField>

        <FormField
          label={t('common.field.email')}
          htmlFor={`${idPrefix}-email`}
          error={errors.email?.message}
        >
          <Input
            id={`${idPrefix}-email`}
            maxLength={64}
            autoComplete="off"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <FormField
          label={t('common.field.phone')}
          htmlFor={`${idPrefix}-phone`}
          error={errors.phone?.message}
        >
          <Input
            id={`${idPrefix}-phone`}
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
      </form>
    </Dialog>
  )
}
