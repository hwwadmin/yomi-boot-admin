import { useTranslation } from 'react-i18next'

import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/datetime'
import type { PermissionItem } from '@/api/types'

export interface PermissionDetailDialogProps {
  permission: PermissionItem
  onClose: () => void
}

export function PermissionDetailDialog({ permission, onClose }: PermissionDetailDialogProps) {
  const { t } = useTranslation()
  const enabled = permission.status === 'ENABLED'
  const isMenu = permission.type === 'MENU'

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.permission.detail.title')}
      size="2xl"
    >
      <DescriptionList>
        <DescriptionItem label={t('system.permission.dialog.name')}>
          {permission.name}
        </DescriptionItem>
        <DescriptionItem label={t('system.permission.dialog.code')}>
          <span className="font-mono text-caption break-all">{permission.code}</span>
        </DescriptionItem>
        <DescriptionItem label={t('system.permission.dialog.type')}>
          <Badge tone={isMenu ? 'primary' : 'info'}>
            {t(isMenu ? 'system.permission.type.menu' : 'system.permission.type.api')}
          </Badge>
        </DescriptionItem>
        <DescriptionItem label={t('common.field.status')}>
          <StatusDot tone={enabled ? 'success' : 'neutral'}>
            {t(enabled ? 'common.status.enabled' : 'common.status.disabled')}
          </StatusDot>
        </DescriptionItem>
        <DescriptionItem label={t('system.permission.columns.resource')} full>
          {isMenu ? (
            <span className="font-mono text-caption break-all">
              {permission.uiPath || t('common.none')}
            </span>
          ) : (
            <span className="inline-flex max-w-full items-center gap-1.5">
              <Badge tone="neutral" className="font-mono">
                {permission.httpMethod || t('common.none')}
              </Badge>
              <span className="font-mono text-caption break-all">
                {permission.httpPath || t('common.none')}
              </span>
            </span>
          )}
        </DescriptionItem>
        <DescriptionItem label={t('common.field.remark')} full>
          {permission.remark || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('common.field.createdAt')}>
          {formatDateTime(permission.createTime)}
        </DescriptionItem>
        <DescriptionItem label={t('common.field.updatedAt')}>
          {formatDateTime(permission.updateTime)}
        </DescriptionItem>
      </DescriptionList>
    </Dialog>
  )
}
