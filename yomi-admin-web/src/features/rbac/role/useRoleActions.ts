import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { deleteRole, refreshRbacCache, setRoleStatus } from '@/features/rbac/role/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

interface UseRoleActionsOptions {
  items: RoleItem[]
  page: number
  onPageChange: (page: number) => void
}

const STATUS_COPY = {
  enableTitleKey: 'system.role.statusConfirm.enableTitle',
  disableTitleKey: 'system.role.statusConfirm.disableTitle',
  enableMessageKey: 'system.role.statusConfirm.enableMessage',
  disableMessageKey: 'system.role.statusConfirm.disableMessage',
  vars: (row: RoleItem) => ({ name: row.name }),
}

const DELETE_COPY = {
  titleKey: 'system.role.deleteConfirm.title',
  messageKey: 'system.role.deleteConfirm.message',
  confirmTextKey: 'system.role.deleteConfirm.confirm',
  tone: 'danger' as const,
  vars: (row: RoleItem) => ({ name: row.name }),
}

export function useRoleActions({ items, page, onPageChange }: UseRoleActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const refreshMutation = useApiMutation({
    mutationFn: refreshRbacCache,
    successMessage: t('system.role.cacheRefresh.success'),
    invalidateKeys: [queryKeys.auth.profileRoot, queryKeys.roles.assignments],
  })
  const { mutate: mutateRefresh } = refreshMutation
  const handleRefreshCache = useCallback(async () => {
    const confirmed = await confirm({
      title: t('system.role.cacheRefresh.title'),
      message: t('system.role.cacheRefresh.message'),
      confirmText: t('system.role.cacheRefresh.confirm'),
    })
    if (!confirmed) return
    mutateRefresh()
  }, [confirm, mutateRefresh, t])

  const statusAction = useStatusAction<RoleItem>({
    mutationFn: (row, next) => setRoleStatus(row.id, next),
    successMessage: t('system.role.statusUpdated'),
    invalidateKeys: [queryKeys.roles.root, queryKeys.roles.assignments, queryKeys.auth.profileRoot],
    copy: STATUS_COPY,
  })
  const deleteAction = useDeleteAction<RoleItem>({
    mutationFn: deleteRole,
    successMessage: t('system.role.deleteSuccess'),
    invalidateKeys: [queryKeys.roles.root, queryKeys.auth.profileRoot],
    items,
    page,
    onPageChange,
    copy: DELETE_COPY,
  })

  return {
    refreshing: refreshMutation.isPending,
    handleRefreshCache,
    ...statusAction,
    ...deleteAction,
  }
}
