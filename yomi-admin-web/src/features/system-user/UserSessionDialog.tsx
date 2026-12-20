import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Tooltip } from '@/components/ui/tooltip'
import { getUserSessions, revokeUserSession, revokeUserSessions } from '@/features/system-user/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useSmoothLoading } from '@/hooks/useSmoothLoading'
import { usePermissions } from '@/app/permissions'
import { createUserSessionColumns } from '@/features/system-user/userSessionColumns'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem, UserSessionItem } from '@/api/types'

export interface UserSessionDialogProps {
  user: UserItem
  onClose: () => void
}

export function UserSessionDialog({ user, onClose }: UserSessionDialogProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { can } = usePermissions()

  const query = useQuery({
    queryKey: queryKeys.users.sessions(user.id),
    queryFn: ({ signal }) => getUserSessions(user.id, signal),
    staleTime: 0,
  })

  const revokeMutation = useApiMutation({
    mutationFn: (sessionId: string) => revokeUserSession(user.id, sessionId),
    successMessage: t('system.user.session.revoked'),
    invalidateKeys: [queryKeys.users.sessions(user.id)],
  })
  const revokeAllMutation = useApiMutation({
    mutationFn: () => revokeUserSessions(user.id),
    successMessage: t('system.user.session.revokedAll'),
    invalidateKeys: [queryKeys.users.sessions(user.id)],
  })

  const { mutate: mutateRevoke } = revokeMutation
  const { mutate: mutateRevokeAll } = revokeAllMutation
  const refreshLoading = useSmoothLoading(query.isFetching)
  const sessions = query.data ?? []
  const hasCurrentSession = sessions.some((session) => session.current)
  const displayName = user.nickname || user.username || ''

  const handleRevoke = useCallback(
    async (session: UserSessionItem) => {
      if (session.current) return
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
      mutateRevoke(session.sessionId)
    },
    [confirm, displayName, mutateRevoke, t],
  )

  const handleRevokeAll = useCallback(async () => {
    if (!sessions.length || hasCurrentSession) return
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
    mutateRevokeAll()
  }, [confirm, displayName, hasCurrentSession, mutateRevokeAll, sessions.length, t])

  const kickingId = revokeMutation.isPending ? (revokeMutation.variables ?? null) : null
  const columns = useMemo(
    () =>
      createUserSessionColumns({
        t,
        can,
        kickingId,
        revokingAll: revokeAllMutation.isPending,
        onRevoke: handleRevoke,
      }),
    [t, can, kickingId, revokeAllMutation.isPending, handleRevoke],
  )

  const revokeAllButton = (
    <Button
      variant="secondary"
      size="sm"
      className="text-danger hover:bg-danger-soft hover:text-danger"
      disabled={!sessions.length || hasCurrentSession || revokeAllMutation.isPending}
      loading={revokeAllMutation.isPending}
      onClick={() => void handleRevokeAll()}
    >
      {t('system.user.session.revokeAll')}
    </Button>
  )

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.user.session.title', { name: displayName })}
      size="3xl"
    >
      {query.isError ? (
        <QueryErrorState
          embedded
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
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
                  loading={refreshLoading}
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
      )}
    </Dialog>
  )
}
