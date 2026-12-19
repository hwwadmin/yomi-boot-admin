import type { TFunction } from 'i18next'
import { z } from 'zod'

export function createPermissionSchema(t: TFunction) {
  return z
    .object({
      type: z.enum(['MENU', 'API']),
      code: z
        .string()
        .trim()
        .min(1, t('system.permission.validation.codeRequired'))
        .min(3, t('validation.permissionCodePattern'))
        .max(96, t('validation.tooLong'))
        .regex(/^[a-z][a-z0-9_]*(?::[a-z][a-z0-9_]*)*$/, t('validation.permissionCodePattern')),
      name: z
        .string()
        .trim()
        .min(1, t('system.permission.validation.nameRequired'))
        .max(32, t('validation.tooLong')),
      uiPath: z
        .string()
        .trim()
        .max(191, t('validation.tooLong'))
        .refine((value) => !/\s/.test(value), t('validation.noWhitespace')),
      httpMethod: z.string(),
      httpPath: z
        .string()
        .trim()
        .max(191, t('validation.tooLong'))
        .refine((value) => !/\s/.test(value), t('validation.noWhitespace')),
      remark: z.string().max(255, t('validation.tooLong')),
    })
    .superRefine((values, ctx) => {
      if (values.type === 'MENU') {
        if (!values.uiPath) {
          ctx.addIssue({
            code: 'custom',
            path: ['uiPath'],
            message: t('system.permission.validation.uiPathRequired'),
          })
        } else if (!values.uiPath.startsWith('/')) {
          ctx.addIssue({
            code: 'custom',
            path: ['uiPath'],
            message: t('system.permission.validation.uiPathPrefix'),
          })
        }
        return
      }
      if (!values.httpMethod) {
        ctx.addIssue({
          code: 'custom',
          path: ['httpMethod'],
          message: t('system.permission.validation.httpMethodRequired'),
        })
      }
      if (!values.httpPath) {
        ctx.addIssue({
          code: 'custom',
          path: ['httpPath'],
          message: t('system.permission.validation.httpPathRequired'),
        })
      } else if (!values.httpPath.startsWith('/')) {
        ctx.addIssue({
          code: 'custom',
          path: ['httpPath'],
          message: t('system.permission.validation.httpPathPrefix'),
        })
      }
    })
}

export type PermissionForm = z.infer<ReturnType<typeof createPermissionSchema>>
