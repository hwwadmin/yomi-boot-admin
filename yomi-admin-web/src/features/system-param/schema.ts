import type { TFunction } from 'i18next'
import { z } from 'zod'

import { PARAM_VALUE_TYPES } from '@/features/system-param/constants'

const INT64_MAX = 2n ** 63n - 1n
const INT64_MIN = -(2n ** 63n)

export function createParamSchema(t: TFunction) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, t('system.param.validation.nameRequired'))
        .max(64, t('validation.tooLong')),
      key: z
        .string()
        .trim()
        .min(1, t('system.param.validation.keyRequired'))
        .max(128, t('validation.tooLong'))
        .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/, t('validation.paramKeyPattern')),
      valueType: z.enum(PARAM_VALUE_TYPES),
      value: z.string(),
      remark: z.string().max(255, t('validation.tooLong')),
    })
    .superRefine((values, ctx) => {
      const raw = values.value
      if ([...raw].length > 2048) {
        ctx.addIssue({
          code: 'custom',
          path: ['value'],
          message: t('validation.param.stringMax'),
        })
        return
      }
      if (values.valueType === 'BOOL') {
        if (raw !== 'true' && raw !== 'false') {
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: t('validation.param.bool'),
          })
        }
        return
      }
      if (values.valueType === 'INT') {
        if (!/^-?\d+$/.test(raw)) {
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: t('validation.param.int'),
          })
          return
        }
        const parsed = BigInt(raw)
        if (parsed < INT64_MIN || parsed > INT64_MAX) {
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: t('validation.param.intRange'),
          })
        }
        return
      }
      if (values.valueType === 'JSON') {
        try {
          JSON.parse(raw)
        } catch {
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: t('validation.param.json'),
          })
        }
      }
    })
}

export type ParamForm = z.infer<ReturnType<typeof createParamSchema>>
