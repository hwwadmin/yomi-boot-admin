import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/datetime'
import type { UserSessionItem } from '@/api/types'

export interface UserSessionColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  kickingId: string | null
  revokingAll: boolean
  onRevoke: (session: UserSessionItem) => void
}

export function createUserSessionColumns({
  t,
  can,
  kickingId,
  revokingAll,
  onRevoke,
}: UserSessionColumnsOptions): ColumnDef<UserSessionItem>[] {
  return [
    {
      id: 'loginIp',
      header: t('system.user.session.columns.loginIp'),
      meta: { minWidth: 150, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-fg">{row.original.loginIp || '-'}</span>
          {row.original.current && <Badge tone="success">{t('system.user.session.current')}</Badge>}
        </div>
      ),
    },
    {
      id: 'userAgent',
      header: t('system.user.session.columns.client'),
      meta: { minWidth: 180 },
      cell: ({ row }) => (
        <span
          className="block max-w-56 truncate text-xs text-fg-muted"
          title={row.original.userAgent}
        >
          {row.original.userAgent || '-'}
        </span>
      ),
    },
    {
      id: 'loginAt',
      header: t('system.user.session.columns.loginAt'),
      meta: { width: 165, cellClassName: 'whitespace-nowrap text-xs text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.loginAt),
    },
    {
      id: 'expireAt',
      header: t('system.user.session.columns.expireAt'),
      meta: { width: 165, cellClassName: 'whitespace-nowrap text-xs text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.expireAt),
    },
    {
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 80, align: 'center' },
      cell: ({ row }) => {
        if (!can('system:user:session:revoke')) return null
        const session = row.original
        return (
          <Button
            variant="danger-ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={session.current || revokingAll}
            loading={kickingId === session.sessionId}
            onClick={() => onRevoke(session)}
          >
            {t('system.user.session.revoke')}
          </Button>
        )
      },
    },
  ]
}
