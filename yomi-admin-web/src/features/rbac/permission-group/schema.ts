import type { TFunction } from 'i18next'

import { createCatalogSchema } from '@/features/rbac/catalogSchema'

export function createPermissionGroupSchema(t: TFunction) {
  return createCatalogSchema(t, {
    code: t('system.permissionGroup.validation.codeRequired'),
    name: t('system.permissionGroup.validation.nameRequired'),
  })
}
