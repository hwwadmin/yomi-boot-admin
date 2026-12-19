import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { useConfirm } from '@/components/admin/confirm-provider'
import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { createUser, updateUser } from '@/features/system-user/api'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { toast } from '@/lib/toast'
import type { UserItem } from '@/api/types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^1\d{10}$/

export interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: UserItem | null
  onSaved: () => void
}

export function UserFormDialog({ open, onOpenChange, editing, onSaved }: UserFormDialogProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const isEdit = editing !== null

  const schema = useMemo(
    () =>
      z.object({
        username: z
          .string()
          .trim()
          .min(1, t('system.user.validation.usernameRequired'))
          .regex(/^[a-zA-Z0-9_]{4,32}$/, t('system.user.validation.usernamePattern')),
        password: isEdit
          ? z.string()
          : z
              .string()
              .min(1, t('system.user.validation.passwordRequired'))
              .min(6, t('validation.passwordLength'))
              .max(72, t('validation.passwordLength')),
        nickname: z
          .string()
          .trim()
          .min(1, t('system.user.validation.nicknameRequired'))
          .max(32, t('validation.tooLong')),
        email: z
          .string()
          .trim()
          .refine((value) => value === '' || EMAIL_PATTERN.test(value), t('validation.email')),
        phone: z
          .string()
          .trim()
          .refine((value) => value === '' || PHONE_PATTERN.test(value), t('validation.phone')),
        status: z.enum(['ENABLED', 'DISABLED']),
      }),
    [isEdit, t],
  )

  type UserForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: '',
      password: '',
      nickname: '',
      email: '',
      phone: '',
      status: 'ENABLED',
    },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!open) return
    idempotency.reset()
    reset(
      editing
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
    )
  }, [open, editing, reset, idempotency])

  const onSubmit = handleSubmit(async (values) => {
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
      if (!confirmed) return
    }

    try {
      if (editing) {
        await updateUser({
          id: editing.id,
          nickname: values.nickname.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          status: values.status,
        })
        toast.success(t('system.user.saveSuccess'))
      } else {
        await createUser(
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
        idempotency.clear()
        toast.success(t('system.user.createSuccess'))
      }
      onOpenChange(false)
      onSaved()
    } catch {
      // 失败保留弹窗内容与幂等键
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t(isEdit ? 'system.user.dialog.editTitle' : 'system.user.dialog.createTitle')}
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
