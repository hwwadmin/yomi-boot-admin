import type { TFunction } from 'i18next'
import { z } from 'zod'

import { EMAIL_PATTERN, PHONE_PATTERN } from '@/lib/validation'

export function createLoginSchema(t: TFunction, captchaRequired: boolean) {
  return z.object({
    username: z.string().trim().min(1, t('auth.validation.usernameRequired')),
    password: z.string().min(1, t('auth.validation.passwordRequired')),
    captchaCode: captchaRequired
      ? z.string().trim().min(1, t('auth.validation.captchaRequired'))
      : z.string(),
  })
}

export type LoginForm = z.infer<ReturnType<typeof createLoginSchema>>

export function createProfileSchema(t: TFunction) {
  return z.object({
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
  })
}

export type ProfileForm = z.infer<ReturnType<typeof createProfileSchema>>

export function createChangePasswordSchema(t: TFunction) {
  return z
    .object({
      oldPassword: z.string().min(1, t('layout.changePassword.validation.oldRequired')),
      newPassword: z
        .string()
        .min(1, t('layout.changePassword.validation.newRequired'))
        .min(6, t('layout.changePassword.validation.length'))
        .max(72, t('layout.changePassword.validation.length')),
      confirmPassword: z.string().min(1, t('layout.changePassword.validation.confirmRequired')),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      path: ['confirmPassword'],
      message: t('layout.changePassword.validation.mismatch'),
    })
}

export type ChangePasswordForm = z.infer<ReturnType<typeof createChangePasswordSchema>>
