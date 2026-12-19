import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { getRoleDetail, bindRoleGroups } from '@/features/rbac/role/api'
import { permissionGroupsAllQueryOptions } from '@/features/rbac/permission-group/queries'
import { permissionsAllQueryOptions } from '@/features/rbac/permission/queries'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

export interface RoleGroupDialogProps {
  role: RoleItem
  onClose: () => void
}

export function RoleGroupDialog({ role, onClose }: RoleGroupDialogProps) {
  const { t } = useTranslation()
  const [selection, setSelection] = useState<{ roleId: string; ids: string[] } | null>(null)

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
  const selectedGroupIds = selection?.roleId === role.id ? selection.ids : detailGroupIds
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

  function toggleGroup(id: string, checked: boolean) {
    const base = selection?.roleId === role.id ? selection.ids : detailGroupIds
    const ids = checked
      ? base.includes(id)
        ? base
        : [...base, id]
      : base.filter((item) => item !== id)
    setSelection({ roleId: role.id, ids })
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.role.groupDialog.title')}
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            disabled={
              !detailQuery.isSuccess || !groupsQuery.isSuccess || !permissionsQuery.isSuccess
            }
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {t('common.action.save')}
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <span className="text-fg-muted">{t('system.role.groupDialog.roleLabel')}</span>
        <span className="truncate font-medium text-fg">{role.name}</span>
        <span className="truncate font-mono text-xs text-fg-subtle">{role.code}</span>
      </div>

      {hasError ? (
        <QueryErrorState
          className="mt-4 border-0 bg-transparent px-0 py-8 shadow-none"
          onRetry={() => {
            void detailQuery.refetch()
            void groupsQuery.refetch()
            void permissionsQuery.refetch()
          }}
          retrying={detailQuery.isFetching || groupsQuery.isFetching || permissionsQuery.isFetching}
        />
      ) : loading ? (
        <div className="mt-4 flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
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
            <div className="mt-4 flex max-h-80 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
              {groups.map((group) => (
                <Checkbox
                  key={group.id}
                  className="w-full rounded-md px-2 py-2 hover:bg-surface-muted"
                  checked={selectedGroupIds.includes(group.id)}
                  onCheckedChange={(checked) => toggleGroup(group.id, checked)}
                >
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm text-fg">{group.name}</span>
                    <span className="font-mono text-xs text-fg-subtle">{group.code}</span>
                    {group.status === 'DISABLED' && (
                      <Badge tone="neutral">{t('system.role.groupDialog.disabledTag')}</Badge>
                    )}
                  </span>
                </Checkbox>
              ))}
            </div>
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
