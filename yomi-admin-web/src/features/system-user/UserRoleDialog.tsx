import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CheckboxList, CheckboxListItem } from '@/components/admin/checkbox-list'
import { DialogActions } from '@/components/admin/dialog-actions'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { EntitySummary } from '@/components/admin/entity-summary'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { bindUserRoles, getUserRoles } from '@/features/system-user/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useSelectionState } from '@/hooks/useSelectionState'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem } from '@/api/types'

export interface UserRoleDialogProps {
  user: UserItem
  onClose: () => void
}

export function UserRoleDialog({ user, onClose }: UserRoleDialogProps) {
  const { t } = useTranslation()
  const [keyword, setKeyword] = useState('')

  const query = useQuery({
    queryKey: queryKeys.users.roles(user.id),
    queryFn: ({ signal }) => getUserRoles(user.id, signal),
    staleTime: 0,
  })

  const { selectedIds: selectedRoleIds, toggle: toggleRole } = useSelectionState(
    user.id,
    query.data?.roleIds ?? [],
  )
  const loading = query.isPending
  const roles = query.data?.roles ?? []
  const normalized = keyword.trim().toLowerCase()
  const filteredRoles = normalized
    ? roles.filter(
        (role) =>
          role.name.toLowerCase().includes(normalized) ||
          role.code.toLowerCase().includes(normalized),
      )
    : roles

  const saveMutation = useApiMutation({
    mutationFn: () => bindUserRoles(user.id, selectedRoleIds),
    successMessage: t('system.user.roleDialog.saved'),
    invalidateKeys: [
      queryKeys.users.root,
      queryKeys.users.roles(user.id),
      queryKeys.auth.profileRoot,
    ],
    onSuccess: onClose,
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.user.roleDialog.title')}
      size="md"
      footer={
        <DialogActions
          onCancel={onClose}
          onConfirm={() => saveMutation.mutate()}
          loading={saveMutation.isPending}
          disabled={!query.isSuccess}
          confirmText={t('common.action.save')}
        />
      }
    >
      <EntitySummary
        className="mb-4"
        label={t('system.user.roleDialog.userLabel')}
        name={user.nickname}
        code={`@${user.username}`}
      />

      <FilterSearchInput
        filter={{
          value: keyword,
          setValue: setKeyword,
          clear: () => setKeyword(''),
        }}
        placeholder={t('system.user.roleDialog.searchPlaceholder')}
      />

      {query.isError ? (
        <QueryErrorState
          embedded
          className="mt-3"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : loading ? (
        <DialogBodySkeleton rows={4} className="mt-3" />
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          title={normalized ? t('common.empty') : t('system.user.roleDialog.empty')}
          className="py-8"
        />
      ) : (
        <CheckboxList className="mt-3 max-h-72 rounded-xl p-1.25">
          {filteredRoles.map((role) => (
            <CheckboxListItem
              key={role.id}
              className="gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-muted has-checked:bg-primary-soft has-checked:font-semibold has-checked:text-primary-text"
              checked={selectedRoleIds.includes(role.id)}
              disabled={role.status === 'DISABLED' && !selectedRoleIds.includes(role.id)}
              onCheckedChange={(checked) => toggleRole(role.id, checked)}
              label={role.name}
              nameClassName="wrap-anywhere"
              code={role.code}
              codeClassName="ml-auto font-mono text-caption font-normal wrap-anywhere text-fg-subtle"
              tag={
                role.status === 'DISABLED' ? (
                  <Badge tone="neutral">{t('system.user.roleDialog.disabledSuffix')}</Badge>
                ) : null
              }
            />
          ))}
        </CheckboxList>
      )}

      <p className="mt-3 text-xs leading-5 text-fg-subtle">{t('system.user.roleDialog.hint')}</p>
    </Dialog>
  )
}
