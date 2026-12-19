import { useTranslation } from 'react-i18next'

import {
  deletePermissionGroup,
  setPermissionGroupStatus,
} from '@/features/rbac/permission-group/api'
import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem } from '@/api/types'

interface UsePermissionGroupActionsOptions {
  items: PermissionGroupItem[]
  page: number
  onPageChange: (page: number) => void
}

const STATUS_COPY = {
  enableTitleKey: 'system.permissionGroup.statusConfirm.enableTitle',
  disableTitleKey: 'system.permissionGroup.statusConfirm.disableTitle',
  enableMessageKey: 'system.permissionGroup.statusConfirm.enableMessage',
  disableMessageKey: 'system.permissionGroup.statusConfirm.disableMessage',
  vars: (row: PermissionGroupItem) => ({ name: row.name }),
}

const DELETE_COPY = {
  titleKey: 'system.permissionGroup.deleteConfirm.title',
  messageKey: 'system.permissionGroup.deleteConfirm.message',
  confirmTextKey: 'system.permissionGroup.deleteConfirm.confirm',
  tone: 'danger' as const,
  vars: (row: PermissionGroupItem) => ({ name: row.name }),
}

export function usePermissionGroupActions({
  items,
  page,
  onPageChange,
}: UsePermissionGroupActionsOptions) {
  const { t } = useTranslation()

  const statusAction = useStatusAction<PermissionGroupItem>({
    mutationFn: (row, next) => setPermissionGroupStatus(row.id, next),
    successMessage: t('system.permissionGroup.statusUpdated'),
    invalidateKeys: [
      queryKeys.permissionGroups.root,
      queryKeys.permissionGroups.all,
      queryKeys.auth.profileRoot,
    ],
    copy: STATUS_COPY,
  })
  const deleteAction = useDeleteAction<PermissionGroupItem>({
    mutationFn: deletePermissionGroup,
    successMessage: t('system.permissionGroup.deleteSuccess'),
    invalidateKeys: [
      queryKeys.permissionGroups.root,
      queryKeys.permissionGroups.all,
      queryKeys.auth.profileRoot,
    ],
    items,
    page,
    onPageChange,
    copy: DELETE_COPY,
  })

  return { ...statusAction, ...deleteAction }
}
