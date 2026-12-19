import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { deletePermission, setPermissionStatus } from '@/features/system-permission/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionItem, Status } from '@/api/types'

interface UsePermissionActionsOptions {
  items: PermissionItem[]
  page: number
  onPageChange: (page: number) => void
}

export function usePermissionActions({ items, page, onPageChange }: UsePermissionActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const statusMutation = useApiMutation({
    mutationFn: (input: { id: string; status: Status }) =>
      setPermissionStatus(input.id, input.status),
    successMessage: t('system.permission.statusUpdated'),
    invalidateKeys: [
      queryKeys.permissions.root,
      queryKeys.permissions.all,
      queryKeys.auth.profileRoot,
    ],
  })
  const deleteMutation = useApiMutation({
    mutationFn: deletePermission,
    successMessage: t('system.permission.deleteSuccess'),
    invalidateKeys: [
      queryKeys.permissions.root,
      queryKeys.permissions.all,
      queryKeys.auth.profileRoot,
    ],
    onSuccess: () => {
      if (items.length === 1 && page > 1) onPageChange(page - 1)
    },
  })
  const { mutate: mutateStatus } = statusMutation
  const { mutate: mutateDelete } = deleteMutation

  const handleStatusChange = useCallback(
    async (row: PermissionItem, next: Status) => {
      const disabling = next === 'DISABLED'
      const confirmed = await confirm({
        title: t(
          disabling
            ? 'system.permission.statusConfirm.disableTitle'
            : 'system.permission.statusConfirm.enableTitle',
        ),
        message: t(
          disabling
            ? 'system.permission.statusConfirm.disableMessage'
            : 'system.permission.statusConfirm.enableMessage',
          { name: row.name },
        ),
      })
      if (!confirmed) return
      mutateStatus({ id: row.id, status: next })
    },
    [confirm, mutateStatus, t],
  )

  const handleDelete = useCallback(
    async (row: PermissionItem) => {
      const confirmed = await confirm({
        title: t('system.permission.deleteConfirm.title'),
        message: t('system.permission.deleteConfirm.message', { name: row.name }),
        confirmText: t('system.permission.deleteConfirm.confirm'),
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
