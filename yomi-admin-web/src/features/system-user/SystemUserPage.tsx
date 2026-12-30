import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CreateButton } from '@/components/admin/create-button'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { StatusFilterSelect } from '@/components/admin/status-filter-select'
import { Checkbox } from '@/components/ui/checkbox'
import { Select } from '@/components/ui/select'
import { listAllRoles } from '@/features/rbac'
import { getUserPage } from '@/features/system-user/api'
import { UserDetailDialog } from '@/features/system-user/UserDetailDialog'
import { UserFormDialog } from '@/features/system-user/UserFormDialog'
import { UserResetPasswordDialog } from '@/features/system-user/UserResetPasswordDialog'
import { UserRoleDialog } from '@/features/system-user/UserRoleDialog'
import { UserSessionDialog } from '@/features/system-user/UserSessionDialog'
import { createUserColumns } from '@/features/system-user/userColumns'
import { useUserActions } from '@/features/system-user/useUserActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import type { ListParamParsers } from '@/hooks/useListParams'
import { useListQuery } from '@/hooks/useListQuery'
import { usePermissions } from '@/app/permissions'
import { parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { Status, UserItem } from '@/api/types'

type UserListParams = {
  page: number
  pageSize: number
  keyword: string
  exact: string
  roleId: string
  status: Status | ''
}

const DEFAULT_PARAMS: UserListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  exact: '',
  roleId: '',
  status: '',
}

const USER_PARSERS: ListParamParsers<UserListParams> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

type UserDialogState =
  | { type: 'detail'; user: UserItem }
  | { type: 'form'; user: UserItem | null }
  | { type: 'roles'; user: UserItem }
  | { type: 'reset-password'; user: UserItem }
  | { type: 'sessions'; user: UserItem }
  | null

export function SystemUserPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [dialog, setDialog] = useState<UserDialogState>(null)
  const canListRoles = can('system:role:list')
  const canToggleStatus = can('system:user:update')
  const {
    params,
    updateParams,
    query: usersQuery,
    items,
    pagination,
  } = useListQuery({
    defaults: DEFAULT_PARAMS,
    parsers: USER_PARSERS,
    queryKey: queryKeys.users.list,
    queryFn: (listParams, signal) =>
      getUserPage(
        {
          page: listParams.page,
          pageSize: listParams.pageSize,
          ...(listParams.exact === '1'
            ? { username: listParams.keyword || undefined }
            : { keyword: listParams.keyword || undefined }),
          roleId: listParams.roleId || undefined,
          status: listParams.status || undefined,
        },
        signal,
      ),
  })

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.options,
    queryFn: ({ signal }) => listAllRoles(signal),
    enabled: canListRoles,
  })

  const { pendingStatusId, deletingId, handleToggleStatus, handleDelete } = useUserActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  const roleOptions = [
    { value: '', label: t('system.user.filters.allRoles') },
    ...(rolesQuery.data ?? []).map((role) => ({ value: role.id, label: role.name })),
  ]

  function handleSearch() {
    if (keywordFilter.submit()) return
    void usersQuery.refetch()
  }

  function resetFilters() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', exact: '', roleId: '', status: '' }, { resetPage: true })
  }

  function handleRoleChange(value: string) {
    updateParams({ roleId: value }, { resetPage: true })
  }

  const handleOpenDetail = useCallback((user: UserItem) => setDialog({ type: 'detail', user }), [])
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
        onOpenDetail: handleOpenDetail,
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
      handleOpenDetail,
      handleEdit,
      handleAssignRoles,
      handleResetPassword,
      handleOpenSessions,
      handleDelete,
    ],
  )

  return (
    <ListPage
      query={usersQuery}
      filters={
        <>
          <FilterSearchInput
            ariaLabel={t('system.user.filters.keyword')}
            className="w-72"
            filter={keywordFilter}
            placeholder={
              params.exact === '1'
                ? t('system.user.exactPlaceholder')
                : t('system.user.searchPlaceholder')
            }
          />
          <Checkbox
            checked={params.exact === '1'}
            onCheckedChange={(checked) =>
              updateParams(
                { exact: checked ? '1' : '', keyword: keywordFilter.value.trim() },
                { resetPage: true },
              )
            }
          >
            {t('system.user.exactMatch')}
          </Checkbox>
          <Select
            aria-label={t('system.user.filters.role')}
            value={params.roleId}
            onValueChange={handleRoleChange}
            options={roleOptions}
            className="w-48"
          />
          <StatusFilterSelect
            ariaLabel={t('system.user.filters.status')}
            value={params.status}
            onChange={(status) => updateParams({ status }, { resetPage: true })}
            allLabel={t('system.user.filters.allStatus')}
            enabledLabel={t('system.user.status.normal')}
            disabledLabel={t('system.user.status.disabled')}
          />
        </>
      }
      actions={
        <CreateButton
          permission="system:user:create"
          label={t('system.user.add')}
          onClick={() => setDialog({ type: 'form', user: null })}
        />
      }
      onSearch={handleSearch}
      onReset={resetFilters}
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      pagination={pagination}
    >
      {dialog?.type === 'detail' && (
        <UserDetailDialog user={dialog.user} onClose={() => setDialog(null)} />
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
    </ListPage>
  )
}
