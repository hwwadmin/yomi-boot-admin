import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import {
  deletePermissionGroup,
  setPermissionGroupStatus,
} from '@/features/system-permission-group/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem, Status } from '@/api/types'

interface UsePermissionGroupActionsOptions {
  items: PermissionGroupItem[]
  page: number
  onPageChange: (page: number) => void
}

export function usePermissionGroupActions({
  items,
  page,
  onPageChange,
}: UsePermissionGroupActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const statusMutation = useApiMutation({
    mutationFn: (input: { id: string; status: Status }) =>
      setPermissionGroupStatus(input.id, input.status),
    successMessage: t('system.permissionGroup.statusUpdated'),
    invalidateKeys: [queryKeys.permissionGroups.root, queryKeys.auth.profileRoot],
  })
  const deleteMutation = useApiMutation({
    mutationFn: deletePermissionGroup,
    successMessage: t('system.permissionGroup.deleteSuccess'),
    invalidateKeys: [queryKeys.permissionGroups.root, queryKeys.auth.profileRoot],
    onSuccess: () => {
      if (items.length === 1 && page > 1) onPageChange(page - 1)
    },
  })
  const { mutate: mutateStatus } = statusMutation
  const { mutate: mutateDelete } = deleteMutation

  const handleStatusChange = useCallback(
    async (row: PermissionGroupItem, next: Status) => {
      const disabling = next === 'DISABLED'
      const confirmed = await confirm({
        title: t(
          disabling
            ? 'system.permissionGroup.statusConfirm.disableTitle'
            : 'system.permissionGroup.statusConfirm.enableTitle',
        ),
        message: t(
          disabling
            ? 'system.permissionGroup.statusConfirm.disableMessage'
            : 'system.permissionGroup.statusConfirm.enableMessage',
          { name: row.name },
        ),
      })
      if (!confirmed) return
      mutateStatus({ id: row.id, status: next })
    },
    [confirm, mutateStatus, t],
  )

  const handleDelete = useCallback(
    async (row: PermissionGroupItem) => {
      const confirmed = await confirm({
        title: t('system.permissionGroup.deleteConfirm.title'),
        message: t('system.permissionGroup.deleteConfirm.message', { name: row.name }),
        confirmText: t('system.permissionGroup.deleteConfirm.confirm'),
        tone: 'danger',
      })
      if (!confirmed) return
      mutateDelete(row.id)
    },
    [confirm, mutateDelete, t],
  )

  return {
    pendingStatusId: statusMutation.isPending ? (statusMutation.variables?.id ?? null) : null,
    deletingId: deleteMutation.isPending ? (deleteMutation.variables ?? null) : null,
    handleStatusChange,
    handleDelete,
  }
}
