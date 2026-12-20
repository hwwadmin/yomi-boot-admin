import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/datetime'
import type { UserItem } from '@/api/types'

export interface UserDetailDialogProps {
  user: UserItem
  onClose: () => void
}

export function UserDetailDialog({ user, onClose }: UserDetailDialogProps) {
  const { t } = useTranslation()
  const enabled = user.status === 'ENABLED'
  const roles = user.roles ?? []

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.user.detail.title')}
      size="2xl"
    >
      <DescriptionList>
        <DescriptionItem label={t('common.field.username')}>
          <span className="font-mono text-caption">{user.username}</span>
        </DescriptionItem>
        <DescriptionItem label={t('common.field.nickname')}>
          {user.nickname || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('common.field.email')}>
          {user.email || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('common.field.phone')}>
          {user.phone || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.user.columns.status')}>
          <StatusDot tone={enabled ? 'success' : 'danger'}>
            {t(enabled ? 'system.user.status.normal' : 'system.user.status.disabled')}
          </StatusDot>
        </DescriptionItem>
        <DescriptionItem label={t('system.user.columns.createdAt')}>
          {formatDateTime(user.createdAt)}
        </DescriptionItem>
        <DescriptionItem label={t('system.user.columns.roles')} full>
          {roles.length === 0 ? (
            <span className="text-fg-subtle">{t('common.none')}</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {roles.map((role) => (
                <Badge key={role.id} tone={role.status === 'ENABLED' ? 'primary' : 'neutral'}>
                  <ShieldCheck className="size-3.25" aria-hidden="true" />
                  {role.name}
                </Badge>
              ))}
            </div>
          )}
        </DescriptionItem>
      </DescriptionList>
    </Dialog>
  )
}
