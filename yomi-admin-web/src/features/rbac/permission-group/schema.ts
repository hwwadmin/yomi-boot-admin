import type { TFunction } from 'i18next'
import { z } from 'zod'

export function createPermissionGroupSchema(t: TFunction) {
  return z.object({
    code: z
      .string()
      .trim()
      .min(1, t('system.permissionGroup.validation.codeRequired'))
      .max(32, t('validation.tooLong'))
      .regex(/^[a-z][a-z0-9_]{2,31}$/, t('validation.roleCodePattern')),
    name: z
      .string()
      .trim()
      .min(1, t('system.permissionGroup.validation.nameRequired'))
      .max(32, t('validation.tooLong')),
    remark: z.string().max(255, t('validation.tooLong')),
  })
}

export type GroupForm = z.infer<ReturnType<typeof createPermissionGroupSchema>>
