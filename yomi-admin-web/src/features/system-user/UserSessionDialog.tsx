import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Tooltip } from '@/components/ui/tooltip'
import { getUserSessions, revokeUserSession, revokeUserSessions } from '@/features/system-user/api'
import { usePermissions } from '@/hooks/usePermissions'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { UserItem, UserSessionItem } from '@/api/types'

export interface UserSessionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: UserItem | null
}

export function UserSessionDialog({ open, onOpenChange, user }: UserSessionDialogProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { can } = usePermissions()
  const [kickingId, setKickingId] = useState<string | null>(null)
  const [revokingAllSessions, setRevokingAllSessions] = useState(false)

  const query = useQuery({
    queryKey: ['user-sessions', user?.id],
    queryFn: () => getUserSessions(user?.id ?? ''),
    enabled: open && user !== null,
    staleTime: 0,
  })

  const sessions = query.data ?? []
  const hasCurrentSession = sessions.some((session) => session.current)
  const displayName = user?.nickname || user?.username || ''

  async function handleRevoke(session: UserSessionItem) {
    if (!user || session.current) return
    const confirmed = await confirm({
      title: t('system.user.session.revokeConfirm.title'),
      message: t('system.user.session.revokeConfirm.message', {
        name: displayName,
        ip: session.loginIp || '-',
      }),
      confirmText: t('system.user.session.revokeConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setKickingId(session.sessionId)
    try {
      await revokeUserSession(user.id, session.sessionId)
      toast.success(t('system.user.session.revoked'))
      await query.refetch()
    } catch {
      // 失败提示由请求层处理
    } finally {
      setKickingId(null)
    }
  }

  async function handleRevokeAll() {
    if (!user || !sessions.length || hasCurrentSession) return
    const confirmed = await confirm({
      title: t('system.user.session.revokeAllConfirm.title'),
      message: t('system.user.session.revokeAllConfirm.message', {
        name: displayName,
        count: sessions.length,
      }),
      confirmText: t('system.user.session.revokeAllConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setRevokingAllSessions(true)
    try {
      await revokeUserSessions(user.id)
      toast.success(t('system.user.session.revokedAll'))
      await query.refetch()
    } catch {
      // 失败提示由请求层处理
    } finally {
      setRevokingAllSessions(false)
    }
  }

  const columns: ColumnDef<UserSessionItem>[] = [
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
            disabled={session.current || revokingAllSessions}
            loading={kickingId === session.sessionId}
            onClick={() => void handleRevoke(session)}
          >
            {t('system.user.session.revoke')}
          </Button>
        )
      },
    },
  ]

  const revokeAllButton = (
    <Button
      variant="secondary"
      size="sm"
      className="text-danger hover:bg-danger-soft hover:text-danger"
      disabled={!sessions.length || hasCurrentSession || revokingAllSessions}
      loading={revokingAllSessions}
      onClick={() => void handleRevokeAll()}
    >
      {t('system.user.session.revokeAll')}
    </Button>
  )

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('system.user.session.title', { name: displayName })}
      size="3xl"
    >
      <DataTable
        className="border-0 p-0 shadow-none"
        columns={columns}
        data={sessions}
        loading={query.isFetching}
        getRowId={(row) => row.sessionId}
        emptyTitle={t('system.user.session.empty')}
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={query.isFetching}
                onClick={() => void query.refetch()}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                {t('system.user.session.refresh')}
              </Button>
              {can('system:user:session:revoke-all') &&
                (hasCurrentSession ? (
                  <Tooltip content={t('system.user.session.currentHint')}>
                    <span className="inline-flex">{revokeAllButton}</span>
                  </Tooltip>
                ) : (
                  revokeAllButton
                ))}
            </div>
            <span className="text-xs text-fg-subtle">
              {t('system.user.session.count', { count: sessions.length })}
            </span>
          </div>
        }
      />
    </Dialog>
  )
}
