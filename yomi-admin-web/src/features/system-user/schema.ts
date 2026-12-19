import type { TFunction } from 'i18next'
import { z } from 'zod'

import { EMAIL_PATTERN, PHONE_PATTERN } from '@/lib/validation'

export function createUserFormSchema(t: TFunction, isEdit: boolean) {
  return z.object({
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
  })
}

export type UserForm = z.infer<ReturnType<typeof createUserFormSchema>>

export function createResetPasswordSchema(t: TFunction) {
  return z.object({
    newPassword: z
      .string()
      .min(1, t('system.user.validation.newPasswordRequired'))
      .min(6, t('validation.passwordLength'))
      .max(72, t('validation.passwordLength')),
  })
}

export type ResetPasswordForm = z.infer<ReturnType<typeof createResetPasswordSchema>>
