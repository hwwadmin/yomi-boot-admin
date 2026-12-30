import type { TFunction } from 'i18next'

import { createCatalogSchema } from '@/features/rbac/catalogSchema'

export function createRoleSchema(t: TFunction) {
  return createCatalogSchema(t, {
    code: t('system.role.validation.codeRequired'),
    name: t('system.role.validation.nameRequired'),
  })
}
