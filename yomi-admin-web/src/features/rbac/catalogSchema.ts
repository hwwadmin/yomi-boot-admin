import type { TFunction } from 'i18next'
import { z } from 'zod'

export function createCatalogSchema(t: TFunction, required: { code: string; name: string }) {
  return z.object({
    code: z
      .string()
      .trim()
      .min(1, required.code)
      .max(32, t('validation.tooLong'))
      .regex(/^[a-z][a-z0-9_]{2,31}$/, t('validation.roleCodePattern')),
    name: z.string().trim().min(1, required.name).max(32, t('validation.tooLong')),
    remark: z.string().max(255, t('validation.tooLong')),
  })
}

export type CatalogForm = z.infer<ReturnType<typeof createCatalogSchema>>
