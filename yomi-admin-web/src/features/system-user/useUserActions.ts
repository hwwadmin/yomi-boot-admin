import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { deleteUser, updateUser } from '@/features/system-user/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { Status, UserItem } from '@/api/types'

interface UseUserActionsOptions {
  items: UserItem[]
  page: number
  onPageChange: (page: number) => void
}

export function useUserActions({ items, page, onPageChange }: UseUserActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const statusMutation = useApiMutation({
    mutationFn: (input: { user: UserItem; status: Status }) =>
      updateUser({
        id: input.user.id,
        nickname: input.user.nickname,
        email: input.user.email,
        phone: input.user.phone,
        status: input.status,
      }),
    successMessage: t('system.user.saveSuccess'),
    invalidateKeys: [queryKeys.users.root],
  })
  const deleteMutation = useApiMutation({
    mutationFn: deleteUser,
    successMessage: t('system.user.deleteSuccess'),
    invalidateKeys: [queryKeys.users.root],
    onSuccess: () => {
      if (items.length === 1 && page > 1) onPageChange(page - 1)
    },
  })
  const { mutate: mutateStatus } = statusMutation
  const { mutate: mutateDelete } = deleteMutation

  const handleToggleStatus = useCallback(
    async (row: UserItem, checked: boolean) => {
      const nextStatus: Status = checked ? 'ENABLED' : 'DISABLED'
      const confirmed = await confirm({
        title: t(
          checked
            ? 'system.user.statusConfirm.enableTitle'
            : 'system.user.statusConfirm.disableTitle',
        ),
        message: t(
          checked
            ? 'system.user.statusConfirm.enableMessage'
            : 'system.user.statusConfirm.disableMessage',
          { name: row.nickname || row.username },
        ),
        confirmText: t('common.action.confirm'),
      })
      if (!confirmed) return
      mutateStatus({ user: row, status: nextStatus })
    },
    [confirm, mutateStatus, t],
  )

  const handleDelete = useCallback(
    async (row: UserItem) => {
      const confirmed = await confirm({
        title: t('system.user.deleteConfirm.title'),
        message: t('system.user.deleteConfirm.message', { name: row.nickname }),
        confirmText: t('system.user.deleteConfirm.confirm'),
        tone: 'danger',
      })
      if (!confirmed) return
      mutateDelete(row.id)
    },
    [confirm, mutateDelete, t],
  )

  return {
    pendingStatusId:
      statusMutation.isPending && statusMutation.variables
        ? statusMutation.variables.user.id
        : null,
    deletingId: deleteMutation.isPending ? (deleteMutation.variables ?? null) : null,
    handleToggleStatus,
    handleDelete,
  }
}
