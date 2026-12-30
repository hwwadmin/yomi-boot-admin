import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CatalogFormDialog } from '@/features/rbac/CatalogFormDialog'
import { createRole, updateRole } from '@/features/rbac/role/api'
import { createRoleSchema } from '@/features/rbac/role/schema'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

export interface RoleFormDialogProps {
  editing: RoleItem | null
  onClose: () => void
}

export function RoleFormDialog({ editing, onClose }: RoleFormDialogProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createRoleSchema(t), [t])

  return (
    <CatalogFormDialog
      editing={editing}
      onClose={onClose}
      schema={schema}
      create={createRole}
      update={updateRole}
      title={t(editing ? 'system.role.dialog.editTitle' : 'system.role.dialog.createTitle')}
      codeLabel={t('system.role.dialog.code')}
      codePlaceholder={t('system.role.dialog.codePlaceholder')}
      nameLabel={t('system.role.dialog.name')}
      successMessage={t(editing ? 'system.role.saveSuccess' : 'system.role.createSuccess')}
      invalidateKeys={[queryKeys.roles.root, queryKeys.auth.profileRoot]}
    />
  )
}
