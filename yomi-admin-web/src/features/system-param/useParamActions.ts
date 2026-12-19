import { useTranslation } from 'react-i18next'

import { deleteParam, setParamStatus } from '@/features/system-param/api'
import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem } from '@/api/types'

interface UseParamActionsOptions {
  items: ParamItem[]
  page: number
  onPageChange: (page: number) => void
}

const STATUS_COPY = {
  enableTitleKey: 'system.param.statusConfirm.enableTitle',
  disableTitleKey: 'system.param.statusConfirm.disableTitle',
  enableMessageKey: 'system.param.statusConfirm.enableMessage',
  disableMessageKey: 'system.param.statusConfirm.disableMessage',
  vars: (row: ParamItem) => ({ key: row.key }),
}

const DELETE_COPY = {
  titleKey: 'system.param.deleteConfirm.title',
  messageKey: 'system.param.deleteConfirm.message',
  confirmTextKey: 'system.param.deleteConfirm.confirm',
  tone: 'danger' as const,
  vars: (row: ParamItem) => ({ key: row.key }),
}

export function useParamActions({ items, page, onPageChange }: UseParamActionsOptions) {
  const { t } = useTranslation()

  const statusAction = useStatusAction<ParamItem>({
    mutationFn: (row, next) => setParamStatus(row.id, next),
    successMessage: t('system.param.statusUpdated'),
    invalidateKeys: [queryKeys.params.root],
    copy: STATUS_COPY,
  })
  const deleteAction = useDeleteAction<ParamItem>({
    mutationFn: deleteParam,
    successMessage: t('system.param.deleteSuccess'),
    invalidateKeys: [queryKeys.params.root],
    items,
    page,
    onPageChange,
    copy: DELETE_COPY,
  })

  return { ...statusAction, ...deleteAction }
}
