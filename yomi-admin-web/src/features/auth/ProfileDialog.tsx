import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { updateProfile } from './api'
import { profileQueryKey, useProfile } from './queries'
import { createProfileSchema, type ProfileForm } from './schema'
import { useFormDialog } from '@/hooks/useFormDialog'
import { useAuthStore } from '@/stores/auth'

export interface ProfileDialogProps {
  onClose: () => void
}

export function ProfileDialog({ onClose }: ProfileDialogProps) {
  const { t } = useTranslation()
  const token = useAuthStore((state) => state.token)
  const queryClient = useQueryClient()
  const userInfo = useProfile().data

  const schema = useMemo(() => createProfileSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<ProfileForm>({
    schema,
    defaultValues: {
      nickname: userInfo?.nickname ?? '',
      email: userInfo?.email ?? '',
      phone: userInfo?.phone ?? '',
    },
    mutationFn: (values) =>
      updateProfile({
        nickname: values.nickname.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      }),
    successMessage: t('layout.profile.success'),
    onClose,
    onSuccess: (data) => {
      if (token) queryClient.setQueryData(profileQueryKey(token), data)
    },
  })

  const {
    register,
    formState: { errors },
  } = form

  const roles = userInfo?.roles ?? []

  return (
    <FormDialog
      onClose={onClose}
      title={t('layout.profile.title')}
      size="md"
      submitting={pending}
      confirmText={t('common.action.save')}
      onSubmit={onSubmit}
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
    </FormDialog>
  )
}
