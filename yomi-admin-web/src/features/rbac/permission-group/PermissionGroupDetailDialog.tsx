import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { usePermissions } from '@/app/permissions'
import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { DetailSection } from '@/components/admin/detail-section'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { permissionGroupDetailQueryOptions } from '@/features/rbac/permission-group/queries'
import { permissionsAllQueryOptions } from '@/features/rbac/permission/queries'
import { formatDateTime } from '@/lib/datetime'
import type { PermissionGroupItem } from '@/api/types'

export interface PermissionGroupDetailDialogProps {
  group: PermissionGroupItem
  onClose: () => void
}

export function PermissionGroupDetailDialog({ group, onClose }: PermissionGroupDetailDialogProps) {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const canListPermissions = can('system:permission:list')

  const detailQuery = useQuery(permissionGroupDetailQueryOptions(group.id))
  const permissionsQuery = useQuery({
    ...permissionsAllQueryOptions,
    enabled: canListPermissions,
  })

  const loading = detailQuery.isPending || (canListPermissions && permissionsQuery.isPending)
  const hasError = detailQuery.isError || (canListPermissions && permissionsQuery.isError)

  const detail = detailQuery.data
  const permissionsById = new Map(
    (permissionsQuery.data ?? []).map((permission) => [permission.id, permission]),
  )
  const permissionIds = detail?.permissionIds ?? []

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.permissionGroup.detail.title')}
      size="2xl"
    >
      {hasError ? (
        <QueryErrorState
          embedded
          onRetry={() => {
            void detailQuery.refetch()
            if (canListPermissions) void permissionsQuery.refetch()
          }}
          retrying={detailQuery.isFetching || permissionsQuery.isFetching}
        />
      ) : loading ? (
        <DialogBodySkeleton rows={6} />
      ) : detail ? (
        <>
          <DescriptionList>
            <DescriptionItem label={t('system.permissionGroup.dialog.name')}>
              {detail.name}
            </DescriptionItem>
            <DescriptionItem label={t('system.permissionGroup.dialog.code')}>
              <span className="font-mono text-caption break-all">{detail.code}</span>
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

          <DetailSection
            title={t('system.permissionGroup.detail.permissions', {
              count: permissionIds.length,
            })}
          >
            {permissionIds.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {permissionIds.map((permissionId) => {
                  const permission = permissionsById.get(permissionId)
                  const disabled = permission?.status === 'DISABLED'
                  return (
                    <Badge key={permissionId} tone={disabled ? 'neutral' : 'primary'}>
                      {permission?.name ?? `#${permissionId}`}
                      {disabled && (
                        <span>{t('system.permissionGroup.permissionDialog.disabledTag')}</span>
                      )}
                    </Badge>
                  )
                })}
              </div>
            ) : (
              <span className="text-sm text-fg-subtle">
                {t('system.permissionGroup.detail.noPermissions')}
              </span>
            )}
          </DetailSection>
        </>
      ) : null}
    </Dialog>
  )
}
