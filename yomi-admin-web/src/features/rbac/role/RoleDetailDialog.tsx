import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { usePermissions } from '@/app/permissions'
import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { DetailSection } from '@/components/admin/detail-section'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { permissionGroupsAllQueryOptions } from '@/features/rbac/permission-group/queries'
import { permissionsAllQueryOptions } from '@/features/rbac/permission/queries'
import { getRoleDetail } from '@/features/rbac/role/api'
import { formatDateTime } from '@/lib/datetime'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

export interface RoleDetailDialogProps {
  role: RoleItem
  onClose: () => void
}

export function RoleDetailDialog({ role, onClose }: RoleDetailDialogProps) {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const canListGroups = can('system:permission-group:list')
  const canListPermissions = can('system:permission:list')

  const detailQuery = useQuery({
    queryKey: queryKeys.roles.detail(role.id),
    queryFn: ({ signal }) => getRoleDetail(role.id, signal),
    staleTime: 0,
  })
  const groupsQuery = useQuery({ ...permissionGroupsAllQueryOptions, enabled: canListGroups })
  const permissionsQuery = useQuery({ ...permissionsAllQueryOptions, enabled: canListPermissions })

  const loading =
    detailQuery.isPending ||
    (canListGroups && groupsQuery.isPending) ||
    (canListPermissions && permissionsQuery.isPending)
  const hasError =
    detailQuery.isError ||
    (canListGroups && groupsQuery.isError) ||
    (canListPermissions && permissionsQuery.isError)

  const detail = detailQuery.data
  const groupsById = new Map((groupsQuery.data ?? []).map((group) => [group.id, group]))
  const permissionsById = new Map(
    (permissionsQuery.data ?? []).map((permission) => [permission.id, permission]),
  )
  const groupIds = detail?.groupIds ?? []
  const permissionIds = detail?.permissionIds ?? []
  const effectiveIds = detail?.effectivePermissionIds ?? []
  const ineffectiveCount = permissionIds.filter((id) => !effectiveIds.includes(id)).length

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.role.detail.title')}
      size="2xl"
    >
      {hasError ? (
        <QueryErrorState
          embedded
          onRetry={() => {
            void detailQuery.refetch()
            if (canListGroups) void groupsQuery.refetch()
            if (canListPermissions) void permissionsQuery.refetch()
          }}
          retrying={detailQuery.isFetching || groupsQuery.isFetching || permissionsQuery.isFetching}
        />
      ) : loading ? (
        <DialogBodySkeleton rows={6} />
      ) : detail ? (
        <>
          <DescriptionList>
            <DescriptionItem label={t('system.role.dialog.name')}>{detail.name}</DescriptionItem>
            <DescriptionItem label={t('system.role.dialog.code')}>
              <span className="font-mono text-caption break-all">{detail.code}</span>
            </DescriptionItem>
            <DescriptionItem label={t('common.field.builtin')}>
              {detail.builtin ? t('common.yes') : t('common.no')}
            </DescriptionItem>
            <DescriptionItem label={t('common.field.status')}>
              <StatusDot tone={detail.status === 'ENABLED' ? 'success' : 'neutral'}>
                {t(
                  detail.status === 'ENABLED' ? 'common.status.enabled' : 'common.status.disabled',
                )}
              </StatusDot>
            </DescriptionItem>
            <DescriptionItem label={t('common.field.remark')} full>
              {detail.remark || t('common.none')}
            </DescriptionItem>
            <DescriptionItem label={t('common.field.createdAt')}>
              {formatDateTime(detail.createTime)}
            </DescriptionItem>
            <DescriptionItem label={t('common.field.updatedAt')}>
              {formatDateTime(detail.updateTime)}
            </DescriptionItem>
          </DescriptionList>

          {detail.builtin ? (
            <p className="mt-4 text-xs leading-5 text-fg-subtle">
              {t('system.role.detail.builtinHint')}
            </p>
          ) : (
            <>
              <DetailSection title={t('system.role.detail.groups', { count: groupIds.length })}>
                {groupIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {groupIds.map((groupId) => {
                      const group = groupsById.get(groupId)
                      const disabled = group?.status === 'DISABLED'
                      return (
                        <Badge key={groupId} tone={disabled ? 'neutral' : 'primary'}>
                          {group?.name ?? `#${groupId}`}
                          {disabled && <span>{t('system.role.groupDialog.disabledTag')}</span>}
                        </Badge>
                      )
                    })}
                  </div>
                ) : (
                  <span className="text-sm text-fg-subtle">{t('system.role.detail.noGroups')}</span>
                )}
              </DetailSection>

              <DetailSection
                title={t('system.role.detail.permissions', { count: permissionIds.length })}
              >
                {permissionIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {permissionIds.map((permissionId) => {
                      const permission = permissionsById.get(permissionId)
                      const effective = effectiveIds.includes(permissionId)
                      return (
                        <Badge key={permissionId} tone={effective ? 'neutral' : 'warning'}>
                          {permission?.name ?? `#${permissionId}`}
                          {!effective && <span>{t('system.role.groupDialog.ineffectiveTag')}</span>}
                        </Badge>
                      )
                    })}
                  </div>
                ) : (
                  <span className="text-sm text-fg-subtle">
                    {t('system.role.detail.noPermissions')}
                  </span>
                )}
              </DetailSection>

              {ineffectiveCount > 0 && (
                <p className="mt-2 text-xs leading-5 text-fg-subtle">
                  {t('system.role.groupDialog.ineffective', { count: ineffectiveCount })}
                </p>
              )}
            </>
          )}
        </>
      ) : null}
    </Dialog>
  )
}
