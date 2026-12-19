import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { deleteRole, refreshRbacCache, setRoleStatus } from '@/features/system-role/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem, Status } from '@/api/types'

interface UseRoleActionsOptions {
  items: RoleItem[]
  page: number
  onPageChange: (page: number) => void
}

export function useRoleActions({ items, page, onPageChange }: UseRoleActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const refreshMutation = useApiMutation({
    mutationFn: refreshRbacCache,
    successMessage: t('system.role.cacheRefresh.success'),
    invalidateKeys: [queryKeys.auth.profileRoot, queryKeys.roles.assignments],
  })
  const statusMutation = useApiMutation({
    mutationFn: (input: { id: string; status: Status }) => setRoleStatus(input.id, input.status),
    successMessage: t('system.role.statusUpdated'),
    invalidateKeys: [queryKeys.roles.root, queryKeys.roles.assignments, queryKeys.auth.profileRoot],
  })
  const deleteMutation = useApiMutation({
    mutationFn: deleteRole,
    successMessage: t('system.role.deleteSuccess'),
    invalidateKeys: [queryKeys.roles.root, queryKeys.auth.profileRoot],
    onSuccess: () => {
      if (items.length === 1 && page > 1) onPageChange(page - 1)
    },
  })
  const { mutate: mutateRefresh } = refreshMutation
  const { mutate: mutateStatus } = statusMutation
  const { mutate: mutateDelete } = deleteMutation

  const handleRefreshCache = useCallback(async () => {
    const confirmed = await confirm({
      title: t('system.role.cacheRefresh.title'),
      message: t('system.role.cacheRefresh.message'),
      confirmText: t('system.role.cacheRefresh.confirm'),
    })
    if (!confirmed) return
    mutateRefresh()
  }, [confirm, mutateRefresh, t])

  const handleStatusChange = useCallback(
    async (row: RoleItem, next: Status) => {
      const disabling = next === 'DISABLED'
      const confirmed = await confirm({
        title: t(
          disabling
            ? 'system.role.statusConfirm.disableTitle'
            : 'system.role.statusConfirm.enableTitle',
        ),
        message: t(
          disabling
            ? 'system.role.statusConfirm.disableMessage'
            : 'system.role.statusConfirm.enableMessage',
          { name: row.name },
        ),
      })
      if (!confirmed) return
      mutateStatus({ id: row.id, status: next })
    },
    [confirm, mutateStatus, t],
  )

  const handleDelete = useCallback(
    async (row: RoleItem) => {
      const confirmed = await confirm({
        title: t('system.role.deleteConfirm.title'),
        message: t('system.role.deleteConfirm.message', { name: row.name }),
        confirmText: t('system.role.deleteConfirm.confirm'),
        tone: 'danger',
      })
      if (!confirmed) return
      mutateDelete(row.id)
    },
    [confirm, mutateDelete, t],
  )

  return {
    refreshing: refreshMutation.isPending,
    pendingStatusId: statusMutation.isPending ? (statusMutation.variables?.id ?? null) : null,
    deletingId: deleteMutation.isPending ? (deleteMutation.variables ?? null) : null,
    handleRefreshCache,
    handleStatusChange,
    handleDelete,
  }
}
