import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { FormField } from '@/components/admin/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { profileQueryKey, updateProfile, useProfile } from '@/features/auth'
import { EMAIL_PATTERN, PHONE_PATTERN } from '@/lib/validation'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useAuthStore } from '@/stores/auth'

export interface ProfileDialogProps {
  onClose: () => void
}

export function ProfileDialog({ onClose }: ProfileDialogProps) {
  const { t } = useTranslation()
  const token = useAuthStore((state) => state.token)
  const queryClient = useQueryClient()
  const userInfo = useProfile().data
  const submittingRef = useRef(false)

  const schema = useMemo(
    () =>
      z.object({
        nickname: z
          .string()
          .trim()
          .min(1, t('layout.profile.validation.nicknameRequired'))
          .max(32, t('validation.tooLong')),
        email: z
          .string()
          .trim()
          .refine((value) => value === '' || EMAIL_PATTERN.test(value), t('validation.email')),
        phone: z
          .string()
          .trim()
          .refine((value) => value === '' || PHONE_PATTERN.test(value), t('validation.phone')),
      }),
    [t],
  )

  type ProfileForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      nickname: userInfo?.nickname ?? '',
      email: userInfo?.email ?? '',
      phone: userInfo?.phone ?? '',
    },
    mode: 'onTouched',
  })

  const mutation = useApiMutation({
    mutationFn: updateProfile,
    successMessage: t('layout.profile.success'),
    onSuccess: (data) => {
      if (token) queryClient.setQueryData(profileQueryKey(token), data)
      onClose()
    },
  })

  const onSubmit = handleSubmit((values) => {
    if (submittingRef.current) return
    submittingRef.current = true
    mutation.mutate(
      {
        nickname: values.nickname.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      },
      {
        onSettled: () => {
          submittingRef.current = false
        },
      },
    )
  })

  const roles = userInfo?.roles ?? []

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('layout.profile.title')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={mutation.isPending} onClick={() => void onSubmit()}>
            {t('common.action.save')}
          </Button>
        </>
      }
    >
      <div className="mb-5 flex items-center gap-3 rounded-lg border border-border bg-surface-muted px-3.5 py-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-base font-semibold text-primary-text select-none"
          aria-hidden="true"
        >
          {(userInfo?.nickname || userInfo?.username || 'U').charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-fg">
            {userInfo?.nickname || t('layout.user.fallbackName')}
          </div>
          <div className="truncate text-xs text-fg-subtle">@{userInfo?.username ?? '-'}</div>
        </div>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={mutation.isPending} />
        <FormField
          label={t('common.field.nickname')}
          htmlFor="profile-nickname"
          required
          error={errors.nickname?.message}
        >
          <Input
            id="profile-nickname"
            maxLength={32}
            placeholder={t('layout.profile.nicknamePlaceholder')}
            invalid={Boolean(errors.nickname)}
            {...register('nickname')}
          />
        </FormField>
        <FormField
          label={t('common.field.email')}
          htmlFor="profile-email"
          error={errors.email?.message}
        >
          <Input
            id="profile-email"
            maxLength={64}
            placeholder={t('layout.profile.emailPlaceholder')}
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>
        <FormField
          label={t('common.field.phone')}
          htmlFor="profile-phone"
          error={errors.phone?.message}
        >
          <Input
            id="profile-phone"
            maxLength={11}
            placeholder={t('layout.profile.phonePlaceholder')}
            invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
        </FormField>
        <FormField label={t('common.field.role')}>
          <div className="flex min-h-6 flex-wrap items-center gap-1.5">
            {roles.length > 0 ? (
              roles.map((role) => (
                <Badge key={role.code} tone={role.status === 'ENABLED' ? 'primary' : 'neutral'}>
                  {role.name}
                </Badge>
              ))
            ) : (
              <span className="text-sm text-fg-subtle">{t('common.none')}</span>
            )}
          </div>
        </FormField>
      </form>
    </Dialog>
  )
}
