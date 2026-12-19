import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { deleteUser, updateUser } from '@/features/system-user/api'
import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem } from '@/api/types'

interface UseUserActionsOptions {
  items: UserItem[]
  page: number
  onPageChange: (page: number) => void
}

const STATUS_COPY = {
  enableTitleKey: 'system.user.statusConfirm.enableTitle',
  disableTitleKey: 'system.user.statusConfirm.disableTitle',
  enableMessageKey: 'system.user.statusConfirm.enableMessage',
  disableMessageKey: 'system.user.statusConfirm.disableMessage',
  vars: (row: UserItem) => ({ name: row.nickname || row.username }),
}

const DELETE_COPY = {
  titleKey: 'system.user.deleteConfirm.title',
  messageKey: 'system.user.deleteConfirm.message',
  confirmTextKey: 'system.user.deleteConfirm.confirm',
  tone: 'danger' as const,
  vars: (row: UserItem) => ({ name: row.nickname }),
}

export function useUserActions({ items, page, onPageChange }: UseUserActionsOptions) {
  const { t } = useTranslation()

  const { pendingStatusId, handleStatusChange } = useStatusAction<UserItem>({
    mutationFn: (row, next) =>
      updateUser({
        id: row.id,
        nickname: row.nickname,
        email: row.email,
        phone: row.phone,
        status: next,
      }),
    successMessage: t('system.user.saveSuccess'),
    invalidateKeys: [queryKeys.users.root],
    copy: STATUS_COPY,
  })
  const handleToggleStatus = useCallback(
    (row: UserItem, checked: boolean) => {
      void handleStatusChange(row, checked ? 'ENABLED' : 'DISABLED')
    },
    [handleStatusChange],
  )
  const deleteAction = useDeleteAction<UserItem>({
    mutationFn: deleteUser,
    successMessage: t('system.user.deleteSuccess'),
    invalidateKeys: [queryKeys.users.root],
    items,
    page,
    onPageChange,
    copy: DELETE_COPY,
  })

  return { pendingStatusId, handleToggleStatus, ...deleteAction }
}
