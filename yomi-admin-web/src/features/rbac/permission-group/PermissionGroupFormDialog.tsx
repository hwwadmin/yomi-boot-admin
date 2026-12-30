import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CatalogFormDialog } from '@/features/rbac/CatalogFormDialog'
import { createPermissionGroup, updatePermissionGroup } from '@/features/rbac/permission-group/api'
import { createPermissionGroupSchema } from '@/features/rbac/permission-group/schema'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem } from '@/api/types'

export interface PermissionGroupFormDialogProps {
  editing: PermissionGroupItem | null
  onClose: () => void
}

export function PermissionGroupFormDialog({ editing, onClose }: PermissionGroupFormDialogProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createPermissionGroupSchema(t), [t])

  return (
    <CatalogFormDialog
      editing={editing}
      onClose={onClose}
      schema={schema}
      create={createPermissionGroup}
      update={updatePermissionGroup}
      title={t(
        editing
          ? 'system.permissionGroup.dialog.editTitle'
          : 'system.permissionGroup.dialog.createTitle',
      )}
      codeLabel={t('system.permissionGroup.dialog.code')}
      codePlaceholder={t('system.permissionGroup.dialog.codePlaceholder')}
      nameLabel={t('system.permissionGroup.dialog.name')}
      successMessage={t(
        editing ? 'system.permissionGroup.saveSuccess' : 'system.permissionGroup.createSuccess',
      )}
      invalidateKeys={[
        queryKeys.permissionGroups.root,
        queryKeys.permissionGroups.all,
        queryKeys.auth.profileRoot,
      ]}
    />
  )
}
