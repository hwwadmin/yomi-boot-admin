import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { deleteParam, setParamStatus } from '@/features/system-param/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem, Status } from '@/api/types'

interface UseParamActionsOptions {
  items: ParamItem[]
  page: number
  onPageChange: (page: number) => void
}

export function useParamActions({ items, page, onPageChange }: UseParamActionsOptions) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  const statusMutation = useApiMutation({
    mutationFn: (input: { id: string; status: Status }) => setParamStatus(input.id, input.status),
    successMessage: t('system.param.statusUpdated'),
    invalidateKeys: [queryKeys.params.root],
  })
  const deleteMutation = useApiMutation({
    mutationFn: deleteParam,
    successMessage: t('system.param.deleteSuccess'),
    invalidateKeys: [queryKeys.params.root],
    onSuccess: () => {
      if (items.length === 1 && page > 1) onPageChange(page - 1)
    },
  })
  const { mutate: mutateStatus } = statusMutation
  const { mutate: mutateDelete } = deleteMutation

  const handleStatusChange = useCallback(
    async (row: ParamItem, next: Status) => {
      const disabling = next === 'DISABLED'
      const confirmed = await confirm({
        title: t(
          disabling
            ? 'system.param.statusConfirm.disableTitle'
            : 'system.param.statusConfirm.enableTitle',
        ),
        message: t(
          disabling
            ? 'system.param.statusConfirm.disableMessage'
            : 'system.param.statusConfirm.enableMessage',
          { key: row.key },
        ),
      })
      if (!confirmed) return
      mutateStatus({ id: row.id, status: next })
    },
    [confirm, mutateStatus, t],
  )

  const handleDelete = useCallback(
    async (row: ParamItem) => {
      const confirmed = await confirm({
        title: t('system.param.deleteConfirm.title'),
        message: t('system.param.deleteConfirm.message', { key: row.key }),
        confirmText: t('system.param.deleteConfirm.confirm'),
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
