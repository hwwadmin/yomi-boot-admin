import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Can } from '@/components/admin/can'
import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { listAllRoles } from '@/features/rbac'
import { getUserPage } from '@/features/system-user/api'
import { UserFormDialog } from '@/features/system-user/UserFormDialog'
import { UserResetPasswordDialog } from '@/features/system-user/UserResetPasswordDialog'
import { UserRoleDialog } from '@/features/system-user/UserRoleDialog'
import { UserSessionDialog } from '@/features/system-user/UserSessionDialog'
import { createUserColumns } from '@/features/system-user/userColumns'
import { useUserActions } from '@/features/system-user/useUserActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { usePermissions } from '@/app/permissions'
import { normalizeStatus, parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { Status, UserItem } from '@/api/types'

type UserListParams = {
  page: number
  pageSize: number
  keyword: string
  roleId: string
  status: Status | ''
}

const DEFAULT_PARAMS: UserListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  roleId: '',
  status: '',
}

const USER_PARSERS: ListParamParsers<UserListParams> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

type UserDialogState =
  | { type: 'form'; user: UserItem | null }
  | { type: 'roles'; user: UserItem }
  | { type: 'reset-password'; user: UserItem }
  | { type: 'sessions'; user: UserItem }
  | null

export function SystemUserPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<UserListParams>(DEFAULT_PARAMS, USER_PARSERS)
  const [dialog, setDialog] = useState<UserDialogState>(null)
  const canListRoles = can('system:role:list')
  const canToggleStatus = can('system:user:update')

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: ({ signal }) =>
      getUserPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          roleId: params.roleId || undefined,
          status: params.status || undefined,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  })
  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.options,
    queryFn: ({ signal }) => listAllRoles(signal),
    enabled: canListRoles,
  })

  const items = usersQuery.data?.items ?? []
  const total = usersQuery.data?.total ?? 0
  usePageBounds(params.page, usersQuery.isSuccess ? total : undefined, params.pageSize, (page) =>
    updateParams({ page }),
  )

  const { pendingStatusId, deletingId, handleToggleStatus, handleDelete } = useUserActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  const roleOptions = [
    { value: '', label: t('system.user.filters.allRoles') },
    ...(rolesQuery.data ?? []).map((role) => ({ value: role.id, label: role.name })),
  ]
  const statusOptions = [
    { value: '', label: t('system.user.filters.allStatus') },
    { value: 'ENABLED', label: t('system.user.status.normal') },
    { value: 'DISABLED', label: t('system.user.status.disabled') },
  ]

  function resetFilters() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', roleId: '', status: '' }, { resetPage: true })
  }

  function handleRoleChange(value: string) {
    updateParams({ roleId: value }, { resetPage: true })
  }

  function handleStatusFilterChange(value: string) {
    updateParams({ status: normalizeStatus(value) }, { resetPage: true })
  }

  const handleEdit = useCallback((user: UserItem) => setDialog({ type: 'form', user }), [])
  const handleAssignRoles = useCallback((user: UserItem) => setDialog({ type: 'roles', user }), [])
  const handleResetPassword = useCallback(
    (user: UserItem) => setDialog({ type: 'reset-password', user }),
    [],
  )
  const handleOpenSessions = useCallback(
    (user: UserItem) => setDialog({ type: 'sessions', user }),
    [],
  )

  const columns = useMemo(
    () =>
      createUserColumns({
        t,
        canToggleStatus,
        pendingStatusId,
        deletingId,
        onToggleStatus: handleToggleStatus,
        onEdit: handleEdit,
        onAssignRoles: handleAssignRoles,
        onResetPassword: handleResetPassword,
        onOpenSessions: handleOpenSessions,
        onDelete: handleDelete,
      }),
    [
      t,
      canToggleStatus,
      pendingStatusId,
      deletingId,
      handleToggleStatus,
      handleEdit,
      handleAssignRoles,
      handleResetPassword,
      handleOpenSessions,
      handleDelete,
    ],
  )

  return (
    <div>
      <ListToolbar
        onReset={resetFilters}
        actions={
          <>
            <Can permission="system:user:create">
              <Button variant="primary" onClick={() => setDialog({ type: 'form', user: null })}>
                <Plus className="size-4" aria-hidden="true" />
                {t('system.user.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          aria-label={t('system.user.filters.keyword')}
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.user.searchPlaceholder')}
          value={keywordFilter.value}
          onChange={(event) => keywordFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') keywordFilter.submit()
          }}
          onClear={keywordFilter.clear}
        />
        <Select
          aria-label={t('system.user.filters.role')}
          value={params.roleId}
          onValueChange={handleRoleChange}
          options={roleOptions}
          className="w-48"
        />
        <Select
          aria-label={t('system.user.filters.status')}
          value={params.status}
          onValueChange={handleStatusFilterChange}
          options={statusOptions}
          className="w-40"
        />
      </ListToolbar>

      {usersQuery.isError ? (
        <QueryErrorState
          onRetry={() => void usersQuery.refetch()}
          retrying={usersQuery.isFetching}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          loading={usersQuery.isFetching}
          getRowId={(row) => row.id}
          pagination={{
            total,
            page: params.page,
            pageSize: params.pageSize,
            onPageChange: (page) => updateParams({ page }),
            onPageSizeChange: (pageSize) => updateParams({ pageSize, page: 1 }),
          }}
        />
      )}

      {dialog?.type === 'form' && (
        <UserFormDialog editing={dialog.user} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'roles' && (
        <UserRoleDialog user={dialog.user} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'reset-password' && (
        <UserResetPasswordDialog target={dialog.user} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'sessions' && (
        <UserSessionDialog user={dialog.user} onClose={() => setDialog(null)} />
      )}
    </div>
  )
}
