import { useTranslation } from 'react-i18next'

import { deletePermission, setPermissionStatus } from '@/features/rbac/permission/api'
import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionItem } from '@/api/types'

interface UsePermissionActionsOptions {
  items: PermissionItem[]
  page: number
  onPageChange: (page: number) => void
}

const STATUS_COPY = {
  enableTitleKey: 'system.permission.statusConfirm.enableTitle',
  disableTitleKey: 'system.permission.statusConfirm.disableTitle',
  enableMessageKey: 'system.permission.statusConfirm.enableMessage',
  disableMessageKey: 'system.permission.statusConfirm.disableMessage',
  vars: (row: PermissionItem) => ({ name: row.name }),
}

const DELETE_COPY = {
  titleKey: 'system.permission.deleteConfirm.title',
  messageKey: 'system.permission.deleteConfirm.message',
  confirmTextKey: 'system.permission.deleteConfirm.confirm',
  tone: 'danger' as const,
  vars: (row: PermissionItem) => ({ name: row.name }),
}

export function usePermissionActions({ items, page, onPageChange }: UsePermissionActionsOptions) {
  const { t } = useTranslation()

  const statusAction = useStatusAction<PermissionItem>({
    mutationFn: (row, next) => setPermissionStatus(row.id, next),
    successMessage: t('system.permission.statusUpdated'),
    invalidateKeys: [
      queryKeys.permissions.root,
      queryKeys.permissions.all,
      queryKeys.auth.profileRoot,
    ],
    copy: STATUS_COPY,
  })
  const deleteAction = useDeleteAction<PermissionItem>({
    mutationFn: deletePermission,
    successMessage: t('system.permission.deleteSuccess'),
    invalidateKeys: [
      queryKeys.permissions.root,
      queryKeys.permissions.all,
      queryKeys.auth.profileRoot,
    ],
    items,
    page,
    onPageChange,
    copy: DELETE_COPY,
  })

  return { ...statusAction, ...deleteAction }
}
