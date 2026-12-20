import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CreateButton } from '@/components/admin/create-button'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { StatusFilterSelect } from '@/components/admin/status-filter-select'
import { getPermissionGroupPage } from '@/features/rbac/permission-group/api'
import { PermissionDialog } from '@/features/rbac/permission-group/PermissionDialog'
import { PermissionGroupDetailDialog } from '@/features/rbac/permission-group/PermissionGroupDetailDialog'
import { PermissionGroupFormDialog } from '@/features/rbac/permission-group/PermissionGroupFormDialog'
import { createPermissionGroupColumns } from '@/features/rbac/permission-group/permissionGroupColumns'
import { usePermissionGroupActions } from '@/features/rbac/permission-group/usePermissionGroupActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination } from '@/hooks/useListPagination'
import { usePermissions } from '@/app/permissions'
import { parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem, Status } from '@/api/types'

type GroupListParams = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULT_PARAMS: GroupListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  status: '',
}

const GROUP_PARSERS: ListParamParsers<GroupListParams> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

type GroupDialogState =
  | { type: 'detail'; group: PermissionGroupItem }
  | { type: 'form'; group: PermissionGroupItem | null }
  | { type: 'permissions'; group: PermissionGroupItem }
  | null

export function SystemPermissionGroupPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<GroupListParams>(DEFAULT_PARAMS, GROUP_PARSERS)
  const [dialog, setDialog] = useState<GroupDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.permissionGroups.list(params),
    queryFn: ({ signal }) =>
      getPermissionGroupPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          status: params.status || undefined,
        },
        signal,
      ),
    staleTime: 0,
    refetchOnMount: 'always',
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const pagination = useListPagination({
    params,
    updateParams,
    total,
    ready: query.isSuccess,
  })

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } =
    usePermissionGroupActions({
      items,
      page: params.page,
      onPageChange: (page) => updateParams({ page }),
    })

  function handleSearch() {
    if (keywordFilter.submit()) return
    void query.refetch()
  }

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', status: '' }, { resetPage: true })
  }

  const handleOpenDetail = useCallback(
    (group: PermissionGroupItem) => setDialog({ type: 'detail', group }),
    [],
  )
  const handleEdit = useCallback(
    (group: PermissionGroupItem) => setDialog({ type: 'form', group }),
    [],
  )
  const handleAssignPermissions = useCallback(
    (group: PermissionGroupItem) => setDialog({ type: 'permissions', group }),
    [],
  )

  const columns = useMemo(
    () =>
      createPermissionGroupColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onOpenDetail: handleOpenDetail,
        onEdit: handleEdit,
        onAssignPermissions: handleAssignPermissions,
        onDelete: handleDelete,
      }),
    [
      t,
      can,
      pendingStatusId,
      deletingId,
      handleStatusChange,
      handleOpenDetail,
      handleEdit,
      handleAssignPermissions,
      handleDelete,
    ],
  )

  return (
    <ListPage
      query={query}
      filters={
        <>
          <FilterSearchInput
            className="w-72"
            filter={keywordFilter}
            placeholder={t('system.permissionGroup.searchPlaceholder')}
          />
          <StatusFilterSelect
            ariaLabel={t('common.field.status')}
            value={params.status}
            onChange={(status) => updateParams({ status }, { resetPage: true })}
            allLabel={t('system.permissionGroup.allStatus')}
          />
        </>
      }
      actions={
        <CreateButton
          permission="system:permission-group:create"
          label={t('system.permissionGroup.add')}
          onClick={() => setDialog({ type: 'form', group: null })}
        />
      }
      onSearch={handleSearch}
      onReset={handleReset}
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      pagination={pagination}
    >
      {dialog?.type === 'detail' && (
        <PermissionGroupDetailDialog group={dialog.group} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'form' && (
        <PermissionGroupFormDialog editing={dialog.group} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'permissions' && (
        <PermissionDialog group={dialog.group} onClose={() => setDialog(null)} />
      )}
    </ListPage>
  )
}
