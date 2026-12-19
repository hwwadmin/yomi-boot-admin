import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { QueryKey } from '@tanstack/react-query'

import { useConfirm } from '@/components/admin/confirm-provider'
import { useApiMutation } from '@/hooks/useApiMutation'
import type { Status } from '@/api/types'

export interface ConfirmCopy<TItem> {
  titleKey: string
  messageKey: string
  confirmTextKey?: string
  tone?: 'default' | 'danger'
  vars: (item: TItem) => Record<string, unknown>
}

export interface StatusConfirmCopy<TItem> {
  enableTitleKey: string
  disableTitleKey: string
  enableMessageKey: string
  disableMessageKey: string
  vars: (item: TItem) => Record<string, unknown>
}

interface UseStatusActionOptions<TItem extends { id: string }> {
  mutationFn: (item: TItem, status: Status) => Promise<unknown>
  successMessage: string
  invalidateKeys: readonly QueryKey[]
  copy: StatusConfirmCopy<TItem>
}

/** 行内启停操作：确认、mutation、pending id 的统一封装 */
export function useStatusAction<TItem extends { id: string }>(
  options: UseStatusActionOptions<TItem>,
) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { copy } = options
  const mutation = useApiMutation({
    mutationFn: (input: { item: TItem; status: Status }) =>
      options.mutationFn(input.item, input.status),
    successMessage: options.successMessage,
    invalidateKeys: options.invalidateKeys,
  })
  const { mutate } = mutation

  const handleStatusChange = useCallback(
    async (item: TItem, next: Status) => {
      const disabling = next === 'DISABLED'
      const confirmed = await confirm({
        title: t(disabling ? copy.disableTitleKey : copy.enableTitleKey),
        message: t(disabling ? copy.disableMessageKey : copy.enableMessageKey, copy.vars(item)),
      })
      if (!confirmed) return
      mutate({ item, status: next })
    },
    [confirm, copy, mutate, t],
  )

  return {
    pendingStatusId: mutation.isPending ? (mutation.variables?.item.id ?? null) : null,
    handleStatusChange,
  }
}

interface UseDeleteActionOptions<TItem extends { id: string }> {
  mutationFn: (id: string) => Promise<unknown>
  successMessage: string
  invalidateKeys: readonly QueryKey[]
  items: TItem[]
  page: number
  onPageChange: (page: number) => void
  copy: ConfirmCopy<TItem>
}

/** 行内删除操作：确认、分页回退、mutation 的统一封装 */
export function useDeleteAction<TItem extends { id: string }>(
  options: UseDeleteActionOptions<TItem>,
) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { copy } = options
  const mutation = useApiMutation({
    mutationFn: (id: string) => options.mutationFn(id),
    successMessage: options.successMessage,
    invalidateKeys: options.invalidateKeys,
    onSuccess: () => {
      if (options.items.length === 1 && options.page > 1) {
        options.onPageChange(options.page - 1)
      }
    },
  })
  const { mutate } = mutation

  const handleDelete = useCallback(
    async (item: TItem) => {
      const confirmed = await confirm({
        title: t(copy.titleKey),
        message: t(copy.messageKey, copy.vars(item)),
        confirmText: copy.confirmTextKey ? t(copy.confirmTextKey) : undefined,
        tone: copy.tone,
      })
      if (!confirmed) return
      mutate(item.id)
    },
    [confirm, copy, mutate, t],
  )

  return {
    deletingId: mutation.isPending ? (mutation.variables ?? null) : null,
    handleDelete,
  }
}
