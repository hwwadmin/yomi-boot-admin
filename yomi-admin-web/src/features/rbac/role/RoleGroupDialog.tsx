import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { CheckboxList, CheckboxListItem } from '@/components/admin/checkbox-list'
import { DialogActions } from '@/components/admin/dialog-actions'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { EntitySummary } from '@/components/admin/entity-summary'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { getRoleDetail, bindRoleGroups } from '@/features/rbac/role/api'
import { permissionGroupsAllQueryOptions } from '@/features/rbac/permission-group/queries'
import { permissionsAllQueryOptions } from '@/features/rbac/permission/queries'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useSelectionState } from '@/hooks/useSelectionState'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

export interface RoleGroupDialogProps {
  role: RoleItem
  onClose: () => void
}

export function RoleGroupDialog({ role, onClose }: RoleGroupDialogProps) {
  const { t } = useTranslation()

  const detailQuery = useQuery({
    queryKey: queryKeys.roles.assignment(role.id),
    queryFn: ({ signal }) => getRoleDetail(role.id, signal),
    staleTime: 0,
  })
  const groupsQuery = useQuery(permissionGroupsAllQueryOptions)
  const permissionsQuery = useQuery(permissionsAllQueryOptions)

  const loading = detailQuery.isPending || groupsQuery.isPending || permissionsQuery.isPending
  const hasError = detailQuery.isError || groupsQuery.isError || permissionsQuery.isError
  const detail = detailQuery.data
  const groups = groupsQuery.data ?? []
  const permissions = permissionsQuery.data ?? []
  const detailGroupIds = detail?.groupIds ?? []
  const { selectedIds: selectedGroupIds, toggle: toggleGroup } = useSelectionState(
    role.id,
    detailGroupIds,
  )
  const permissionIds = detail?.permissionIds ?? []
  const effectiveIds = detail?.effectivePermissionIds ?? []
  const aggregatedPermissions = permissions.filter((item) => permissionIds.includes(item.id))
  const ineffectiveCount = aggregatedPermissions.filter(
    (item) => !effectiveIds.includes(item.id),
  ).length

  const saveMutation = useApiMutation({
    mutationFn: () => bindRoleGroups(role.id, selectedGroupIds),
    successMessage: t('system.role.groupDialog.saved'),
    invalidateKeys: [
      queryKeys.roles.root,
      queryKeys.roles.assignment(role.id),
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
      title={t('system.role.groupDialog.title')}
      size="2xl"
      footer={
        <DialogActions
          onCancel={onClose}
          onConfirm={() => saveMutation.mutate()}
          loading={saveMutation.isPending}
          disabled={
            !detailQuery.isSuccess || !groupsQuery.isSuccess || !permissionsQuery.isSuccess
          }
          confirmText={t('common.action.save')}
        />
      }
    >
      <EntitySummary
        label={t('system.role.groupDialog.roleLabel')}
        name={role.name}
        code={role.code}
      />

      {hasError ? (
        <QueryErrorState
          embedded
          className="mt-4"
          onRetry={() => {
            void detailQuery.refetch()
            void groupsQuery.refetch()
            void permissionsQuery.refetch()
          }}
          retrying={detailQuery.isFetching || groupsQuery.isFetching || permissionsQuery.isFetching}
        />
      ) : loading ? (
        <div className="mt-4 flex flex-col gap-2">
          <DialogBodySkeleton rows={4} />
          <Skeleton className="mt-4 h-4 w-40" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-6 w-20" />
          </div>
        </div>
      ) : (
        <>
          {groups.length === 0 ? (
            <EmptyState title={t('system.role.groupDialog.empty')} className="py-8" />
          ) : (
            <CheckboxList className="mt-4 max-h-80">
              {groups.map((group) => (
                <CheckboxListItem
                  key={group.id}
                  checked={selectedGroupIds.includes(group.id)}
                  onCheckedChange={(checked) => toggleGroup(group.id, checked)}
                  label={group.name}
                  code={group.code}
                  tag={
                    group.status === 'DISABLED' ? (
                      <Badge tone="neutral">{t('system.role.groupDialog.disabledTag')}</Badge>
                    ) : null
                  }
                />
              ))}
            </CheckboxList>
          )}
          <p className="mt-2 text-xs leading-5 text-fg-subtle">
            {t('system.role.groupDialog.hint')}
          </p>

          <div className="my-5 flex items-center gap-3">
            <span className="text-xs font-medium text-fg-subtle">
              {t('system.role.groupDialog.aggregated', { count: aggregatedPermissions.length })}
            </span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {aggregatedPermissions.length > 0 ? (
              aggregatedPermissions.map((item) => {
                const effective = effectiveIds.includes(item.id)
                return (
                  <Badge key={item.id} tone={effective ? 'neutral' : 'warning'}>
                    {item.name}
                    {!effective && <span>{t('system.role.groupDialog.ineffectiveTag')}</span>}
                  </Badge>
                )
              })
            ) : (
              <span className="text-sm text-fg-subtle">
                {t('system.role.groupDialog.noGroups')}
              </span>
            )}
          </div>
          {ineffectiveCount > 0 && (
            <p className="mt-2 text-xs leading-5 text-fg-subtle">
              {t('system.role.groupDialog.ineffective', { count: ineffectiveCount })}
            </p>
          )}
        </>
      )}
    </Dialog>
  )
}
