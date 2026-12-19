import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { bindUserRoles, getUserRoles } from '@/features/system-user/api'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { UserItem } from '@/api/types'

export interface UserRoleDialogProps {
  user: UserItem
  onClose: () => void
}

export function UserRoleDialog({ user, onClose }: UserRoleDialogProps) {
  const { t } = useTranslation()
  const [selection, setSelection] = useState<{ userId: string; ids: string[] } | null>(null)
  const [keyword, setKeyword] = useState('')

  const query = useQuery({
    queryKey: queryKeys.users.roles(user.id),
    queryFn: ({ signal }) => getUserRoles(user.id, signal),
    staleTime: 0,
  })

  const selectedRoleIds =
    selection?.userId === user.id ? selection.ids : (query.data?.roleIds ?? [])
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

  function toggleRole(id: string, checked: boolean) {
    const base = selection?.userId === user.id ? selection.ids : (query.data?.roleIds ?? [])
    const ids = checked
      ? base.includes(id)
        ? base
        : [...base, id]
      : base.filter((item) => item !== id)
    setSelection({ userId: user.id, ids })
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.user.roleDialog.title')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            disabled={!query.isSuccess}
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {t('common.action.save')}
          </Button>
        </>
      }
    >
      <div className="mb-4 flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <span className="text-fg-muted">{t('system.user.roleDialog.userLabel')}</span>
        <span className="truncate font-medium text-fg">{user.nickname}</span>
        <span className="truncate font-mono text-xs text-fg-subtle">@{user.username}</span>
      </div>

      <Input
        clearable
        leadingIcon={<Search className="size-4" aria-hidden="true" />}
        placeholder={t('system.user.roleDialog.searchPlaceholder')}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onClear={() => setKeyword('')}
      />

      {query.isError ? (
        <QueryErrorState
          className="mt-3 border-0 bg-transparent px-0 py-8 shadow-none"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : loading ? (
        <div className="mt-3 flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          title={normalized ? t('common.empty') : t('system.user.roleDialog.empty')}
          className="py-8"
        />
      ) : (
        <div className="mt-3 flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-xl border border-border p-1.25">
          {filteredRoles.map((role) => (
            <Checkbox
              key={role.id}
              className="w-full gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-muted has-checked:bg-primary-soft has-checked:font-semibold has-checked:text-primary-text"
              checked={selectedRoleIds.includes(role.id)}
              disabled={role.status === 'DISABLED' && !selectedRoleIds.includes(role.id)}
              onCheckedChange={(checked) => toggleRole(role.id, checked)}
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-sm wrap-anywhere">{role.name}</span>
                <span className="ml-auto font-mono text-caption font-normal wrap-anywhere text-fg-subtle">
                  {role.code}
                </span>
                {role.status === 'DISABLED' && (
                  <Badge tone="neutral">{t('system.user.roleDialog.disabledSuffix')}</Badge>
                )}
              </span>
            </Checkbox>
          ))}
        </div>
      )}

      <p className="mt-3 text-xs leading-5 text-fg-subtle">{t('system.user.roleDialog.hint')}</p>
    </Dialog>
  )
}
